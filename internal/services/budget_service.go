package services

import (
	"context"
	"errors"
	"fmt"
	"math"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"github.com/emilijan-koteski/monexa/internal/requests"
	"github.com/emilijan-koteski/monexa/internal/responses"
	"github.com/emilijan-koteski/monexa/internal/utils"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const (
	maxBudgetNameLength = 60
	maxBudgetAmount     = 999_999_999_999.99
	maxBudgetCategories = 1000
)

var ErrBudgetExists = errors.New("a budget for the same categories and period already exists")

type BudgetService struct {
	db              *gorm.DB
	currencyService *CurrencyService
}

func NewBudgetService(db *gorm.DB, currencyService *CurrencyService) *BudgetService {
	return &BudgetService{db: db, currencyService: currencyService}
}

func (s *BudgetService) IsOwner(ctx context.Context, userID uint, budgetID uint) (bool, error) {
	var budget models.Budget
	if err := s.db.WithContext(ctx).Select("user_id").First(&budget, budgetID).Error; err != nil {
		return false, err
	}
	return budget.UserID == userID, nil
}

func (s *BudgetService) GetAll(ctx context.Context, userID uint, req requests.BudgetListRequest) ([]responses.BudgetResponse, error) {
	today, err := parseTodayOrDefault(req.Today)
	if err != nil {
		return nil, err
	}
	budgets, err := s.loadBudgets(ctx, "user_id = ?", userID)
	if err != nil {
		return nil, err
	}
	return s.withCurrentPeriod(ctx, userID, budgets, today)
}

func (s *BudgetService) GetDetails(ctx context.Context, userID uint, budgetID uint, req requests.BudgetDetailsRequest) (*responses.BudgetDetailsResponse, error) {
	today, err := parseTodayOrDefault(req.Today)
	if err != nil {
		return nil, err
	}
	budgets, err := s.loadBudgets(ctx, "id = ?", budgetID)
	if err != nil {
		return nil, err
	}
	if len(budgets) == 0 {
		return nil, gorm.ErrRecordNotFound
	}
	budget := budgets[0]

	firstRecordDay, err := s.firstRecordDay(ctx, userID, today)
	if err != nil {
		return nil, err
	}
	current := budgetPeriodContaining(today, budget.Period)
	history := historyPeriods(current, firstRecordDay)
	selected := current
	if req.PeriodStart != "" {
		index := slices.IndexFunc(history, func(period budgetPeriod) bool { return formatDay(period.start) == req.PeriodStart })
		if index < 0 {
			return nil, invalidInput("periodStart must be the first day of a period in the budget's history")
		}
		selected = history[index]
	}

	expenses, err := s.loadExpenses(ctx, userID, history[len(history)-1].start, current.next)
	if err != nil {
		return nil, err
	}
	converted, err := s.convertExpenses(ctx, expenses, budget.Currency)
	if err != nil {
		return nil, err
	}
	return budgetDetailsResponse(budget, converted, history, selected, today), nil
}

func (s *BudgetService) Suggest(ctx context.Context, userID uint, req requests.BudgetSuggestionRequest) (*responses.BudgetSuggestionResponse, error) {
	today, err := parseTodayOrDefault(req.Today)
	if err != nil {
		return nil, err
	}
	if err := validatePeriodAndCurrency(req.Period, req.Currency); err != nil {
		return nil, err
	}
	scope, err := newBudgetScope(req.AllCategories, req.CategoryIDs)
	if err != nil {
		return nil, err
	}
	if err := ensureExpenseCategories(s.db.WithContext(ctx), userID, scope.categoryIDs); err != nil {
		return nil, err
	}

	firstRecordDay, err := s.firstRecordDay(ctx, userID, today)
	if err != nil {
		return nil, err
	}
	current := budgetPeriodContaining(today, req.Period)
	periods := suggestionPeriods(current, firstRecordDay)
	if len(periods) == 0 {
		return budgetSuggestion(nil, nil), nil
	}
	expenses, err := s.loadExpenses(ctx, userID, periods[0].start, current.start)
	if err != nil {
		return nil, err
	}
	converted, err := s.convertExpenses(ctx, scope.expensesOf(expenses), req.Currency)
	if err != nil {
		return nil, err
	}
	return budgetSuggestion(converted, periods), nil
}

func (s *BudgetService) Create(ctx context.Context, userID uint, req requests.BudgetRequest) (*responses.BudgetResponse, error) {
	today, err := parseToday(req.Today)
	if err != nil {
		return nil, err
	}
	name, err := cleanBudgetName(req.Name)
	if err != nil {
		return nil, err
	}
	if err := validatePeriodAndCurrency(req.Period, req.Currency); err != nil {
		return nil, err
	}
	scope, err := newBudgetScope(req.AllCategories != nil && *req.AllCategories, req.CategoryIDs)
	if err != nil {
		return nil, err
	}
	if req.Amount == nil {
		return nil, invalidInput("invalid amount")
	}
	if err := validateBudgetAmount(*req.Amount); err != nil {
		return nil, err
	}

	budget := models.Budget{
		UserID:        userID,
		Name:          name,
		AllCategories: scope.allCategories,
		Period:        req.Period,
		Currency:      req.Currency,
		Limits:        []models.BudgetLimit{{Amount: *req.Amount, EffectiveFrom: budgetPeriodContaining(today, req.Period).start}},
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockBudgetOwner(tx, userID); err != nil {
			return err
		}
		if err := ensureScopeAvailable(tx, budget, scope); err != nil {
			return err
		}
		if err := tx.Create(&budget).Error; err != nil {
			return fmt.Errorf("failed to create budget: %w", err)
		}
		return addBudgetCategories(tx, budget.ID, scope.categoryIDs)
	})
	if err != nil {
		return nil, err
	}
	return s.getWithCurrentPeriod(ctx, userID, budget.ID, today)
}

// Update changes the name, amount or categories that the request contains; the period and currency are fixed.
func (s *BudgetService) Update(ctx context.Context, userID uint, budgetID uint, req requests.BudgetRequest) (*responses.BudgetResponse, error) {
	today, err := parseToday(req.Today)
	if err != nil {
		return nil, err
	}
	updates := map[string]any{}
	if req.Name != nil {
		if updates["name"], err = cleanBudgetName(req.Name); err != nil {
			return nil, err
		}
	}
	if req.Amount != nil {
		if err := validateBudgetAmount(*req.Amount); err != nil {
			return nil, err
		}
	}
	var newScope *budgetScope
	if req.AllCategories != nil || req.CategoryIDs != nil {
		scope, err := newBudgetScope(req.AllCategories != nil && *req.AllCategories, req.CategoryIDs)
		if err != nil {
			return nil, err
		}
		newScope = &scope
		updates["all_categories"] = scope.allCategories
	}

	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockBudgetOwner(tx, userID); err != nil {
			return err
		}
		var budget models.Budget
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&budget, budgetID).Error; err != nil {
			return err
		}
		if newScope != nil {
			if err := replaceBudgetCategories(tx, budget, *newScope); err != nil {
				return err
			}
		}
		if req.Amount != nil {
			if err := setBudgetLimit(tx, budgetID, *req.Amount, budgetPeriodContaining(today, budget.Period).start); err != nil {
				return err
			}
		}
		return tx.Model(&budget).Updates(updates).Error
	})
	if err != nil {
		return nil, err
	}
	return s.getWithCurrentPeriod(ctx, userID, budgetID, today)
}

func (s *BudgetService) Delete(ctx context.Context, userID uint, budgetID uint) error {
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockBudgetOwner(tx, userID); err != nil {
			return err
		}
		return tx.Delete(&models.Budget{}, budgetID).Error
	})
}

// loadBudgets reads the budgets with their categories and limits from one snapshot, so a concurrent change is seen completely or not at all.
func (s *BudgetService) loadBudgets(ctx context.Context, condition string, id uint) ([]models.Budget, error) {
	var budgets []models.Budget
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		return tx.Preload("Categories").
			Preload("Limits", func(db *gorm.DB) *gorm.DB { return db.Order("effective_from") }).
			Where(condition, id).
			Order("period, all_categories DESC, id").
			Find(&budgets).Error
	}, readOnlySnapshot())
	if err != nil {
		return nil, fmt.Errorf("failed to load budgets: %w", err)
	}
	return budgets, nil
}

func (s *BudgetService) getWithCurrentPeriod(ctx context.Context, userID uint, budgetID uint, today time.Time) (*responses.BudgetResponse, error) {
	budgets, err := s.loadBudgets(ctx, "id = ?", budgetID)
	if err != nil {
		return nil, err
	}
	if len(budgets) == 0 {
		return nil, gorm.ErrRecordNotFound
	}
	result, err := s.withCurrentPeriod(ctx, userID, budgets, today)
	if err != nil {
		return nil, err
	}
	return &result[0], nil
}

func (s *BudgetService) withCurrentPeriod(ctx context.Context, userID uint, budgets []models.Budget, today time.Time) ([]responses.BudgetResponse, error) {
	result := make([]responses.BudgetResponse, 0, len(budgets))
	if len(budgets) == 0 {
		return result, nil
	}

	from, until := today, today
	for _, budget := range budgets {
		period := budgetPeriodContaining(today, budget.Period)
		if period.start.Before(from) {
			from = period.start
		}
		if period.next.After(until) {
			until = period.next
		}
	}
	expenses, err := s.loadExpenses(ctx, userID, from, until)
	if err != nil {
		return nil, err
	}

	convertedTo := make(map[types.CurrencyType][]models.Record)
	for _, budget := range budgets {
		if _, exists := convertedTo[budget.Currency]; !exists {
			if convertedTo[budget.Currency], err = s.convertExpenses(ctx, expenses, budget.Currency); err != nil {
				return nil, err
			}
		}
		result = append(result, budgetResponse(budget, convertedTo[budget.Currency], today))
	}
	return result, nil
}

// loadExpenses returns the user's expenses from one day up to but not including another, summed per category, currency and UTC day.
func (s *BudgetService) loadExpenses(ctx context.Context, userID uint, from, until time.Time) ([]models.Record, error) {
	var expenses []models.Record
	if err := s.db.WithContext(ctx).Raw(`
		select r.category_id, r.currency, (r.date at time zone 'UTC')::date as date, sum(r.amount) as amount
		from records r
		join categories c on c.id = r.category_id and c.deleted_at is null and c.type = ?
		where r.user_id = ? and r.deleted_at is null and r.date >= ? and r.date < ?
		group by 1, 2, 3
	`, types.Expense, userID, from, until).Scan(&expenses).Error; err != nil {
		return nil, fmt.Errorf("failed to load expenses: %w", err)
	}
	return expenses, nil
}

func (s *BudgetService) convertExpenses(ctx context.Context, expenses []models.Record, target types.CurrencyType) ([]models.Record, error) {
	rates, err := s.currencyService.GetHistoricalRatesForRecords(ctx, expenses, target)
	if err != nil {
		return nil, fmt.Errorf("failed to get historical exchange rates: %w", err)
	}
	converted := slices.Clone(expenses)
	for i, expense := range converted {
		if expense.Currency == target {
			continue
		}
		rate, exists := rates[fmt.Sprintf("%s_%s_%s", formatDay(expense.Date), expense.Currency, target)]
		if !exists {
			return nil, fmt.Errorf("no rate found for %s->%s on %s", expense.Currency, target, formatDay(expense.Date))
		}
		converted[i].Amount *= rate
		converted[i].Currency = target
	}
	return converted, nil
}

// firstRecordDay returns the UTC day of the user's first record, or the fallback when there are no records.
func (s *BudgetService) firstRecordDay(ctx context.Context, userID uint, fallback time.Time) (time.Time, error) {
	var day time.Time
	if err := s.db.WithContext(ctx).
		Model(&models.Record{}).
		Where("user_id = ?", userID).
		Select("(coalesce(min(date), ?) at time zone 'UTC')::date", fallback).
		Scan(&day).Error; err != nil {
		return time.Time{}, fmt.Errorf("failed to find the first record: %w", err)
	}
	return day, nil
}

// lockBudgetOwner serializes everything that changes a user's budgets, without blocking the records they add meanwhile.
func lockBudgetOwner(tx *gorm.DB, userID uint) error {
	return tx.Clauses(clause.Locking{Strength: "NO KEY UPDATE"}).Select("id").First(&models.User{}, userID).Error
}

// ensureScopeAvailable locks the chosen categories against deletion and checks that no other budget has the same scope and period.
func ensureScopeAvailable(tx *gorm.DB, budget models.Budget, scope budgetScope) error {
	if err := ensureExpenseCategories(tx.Clauses(clause.Locking{Strength: "SHARE"}), budget.UserID, scope.categoryIDs); err != nil {
		return err
	}
	var others []models.Budget
	if err := tx.Preload("Categories").
		Where("user_id = ? AND period = ? AND id <> ?", budget.UserID, budget.Period, budget.ID).
		Find(&others).Error; err != nil {
		return fmt.Errorf("failed to check for the same budget: %w", err)
	}
	for _, other := range others {
		if scopeOf(other).equals(scope) {
			return ErrBudgetExists
		}
	}
	return nil
}

func ensureExpenseCategories(db *gorm.DB, userID uint, categoryIDs []uint) error {
	if len(categoryIDs) == 0 {
		return nil
	}
	var found []uint
	if err := db.Model(&models.Category{}).
		Where("id IN ? AND user_id = ? AND type = ?", categoryIDs, userID, types.Expense).
		Order("id").
		Pluck("id", &found).Error; err != nil {
		return fmt.Errorf("failed to verify categories: %w", err)
	}
	if len(found) != len(categoryIDs) {
		return invalidInput("a budget can only cover your own expense categories")
	}
	return nil
}

func addBudgetCategories(tx *gorm.DB, budgetID uint, categoryIDs []uint) error {
	if len(categoryIDs) == 0 {
		return nil
	}
	rows := make([]models.BudgetCategory, 0, len(categoryIDs))
	for _, categoryID := range categoryIDs {
		rows = append(rows, models.BudgetCategory{BudgetID: budgetID, CategoryID: categoryID})
	}
	if err := tx.Create(&rows).Error; err != nil {
		return fmt.Errorf("failed to add budget categories: %w", err)
	}
	return nil
}

func replaceBudgetCategories(tx *gorm.DB, budget models.Budget, scope budgetScope) error {
	if err := ensureScopeAvailable(tx, budget, scope); err != nil {
		return err
	}
	if err := tx.Where("budget_id = ?", budget.ID).Delete(&models.BudgetCategory{}).Error; err != nil {
		return fmt.Errorf("failed to remove budget categories: %w", err)
	}
	return addBudgetCategories(tx, budget.ID, scope.categoryIDs)
}

// setBudgetLimit applies an amount to the period that starts on the given day and to every later one.
func setBudgetLimit(tx *gorm.DB, budgetID uint, amount float64, periodStart time.Time) error {
	if err := tx.Where("budget_id = ? AND effective_from > ?", budgetID, periodStart).Delete(&models.BudgetLimit{}).Error; err != nil {
		return fmt.Errorf("failed to remove later limits: %w", err)
	}
	if err := tx.Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "budget_id"}, {Name: "effective_from"}},
		DoUpdates: clause.AssignmentColumns([]string{"amount"}),
	}).Create(&models.BudgetLimit{BudgetID: budgetID, Amount: amount, EffectiveFrom: periodStart}).Error; err != nil {
		return fmt.Errorf("failed to set limit: %w", err)
	}
	return nil
}

// removeCategoryFromBudgets also deletes the budgets left without a category, because they must not start to cover everything.
// The caller holds the lock of lockBudgetOwner.
func removeCategoryFromBudgets(tx *gorm.DB, userID uint, categoryID uint) error {
	if err := tx.Where("category_id = ?", categoryID).Delete(&models.BudgetCategory{}).Error; err != nil {
		return fmt.Errorf("failed to remove category from budgets: %w", err)
	}
	if err := tx.Where("user_id = ? AND NOT all_categories", userID).
		Where("NOT EXISTS (SELECT 1 FROM budget_categories WHERE budget_id = budgets.id)").
		Delete(&models.Budget{}).Error; err != nil {
		return fmt.Errorf("failed to delete budgets without categories: %w", err)
	}
	return nil
}

func ensureNotBudgeted(tx *gorm.DB, categoryID uint) error {
	var count int64
	if err := tx.Model(&models.BudgetCategory{}).Where("category_id = ?", categoryID).Count(&count).Error; err != nil {
		return fmt.Errorf("failed to check budgets: %w", err)
	}
	if count > 0 {
		return fmt.Errorf("%w: cannot change the type of a category that is used by a budget", ErrInUse)
	}
	return nil
}

func newBudgetScope(allCategories bool, categoryIDs []uint) (budgetScope, error) {
	if allCategories == (len(categoryIDs) > 0) {
		return budgetScope{}, invalidInput("choose either all categories or at least one category")
	}
	sorted := slices.Clone(categoryIDs)
	slices.Sort(sorted)
	if len(sorted) > maxBudgetCategories || len(sorted) > 0 && sorted[len(sorted)-1] > math.MaxInt64 {
		return budgetScope{}, invalidInput("invalid categories")
	}
	return budgetScope{allCategories: allCategories, categoryIDs: slices.Compact(sorted)}, nil
}

func cleanBudgetName(name *string) (*string, error) {
	if name == nil {
		return nil, nil
	}
	trimmed := strings.TrimSpace(*name)
	if utf8.RuneCountInString(trimmed) > maxBudgetNameLength {
		return nil, invalidInput(fmt.Sprintf("the name can be at most %d characters", maxBudgetNameLength))
	}
	if strings.ContainsRune(trimmed, 0) {
		return nil, invalidInput("the name contains an invalid character")
	}
	return utils.NilIfEmpty(&trimmed), nil
}

func validateBudgetAmount(amount float64) error {
	if amount < utils.MinAmount || amount > maxBudgetAmount {
		return invalidInput("invalid amount")
	}
	return nil
}

func validatePeriodAndCurrency(period types.BudgetPeriodType, currency types.CurrencyType) error {
	if !types.IsValidBudgetPeriodType(period) {
		return invalidInput("invalid period")
	}
	if !types.IsValidCurrencyType(currency) {
		return invalidInput("invalid currency")
	}
	return nil
}

// parseToday reads the user's own date, which can be a day away from the server's UTC date but no more.
func parseToday(value string) (time.Time, error) {
	today, err := time.Parse(time.DateOnly, value)
	if err != nil || today.Sub(truncateToDate(time.Now())).Abs() > 24*time.Hour {
		return time.Time{}, invalidInput("today must be the current date as YYYY-MM-DD")
	}
	return today, nil
}

func parseTodayOrDefault(value string) (time.Time, error) {
	if value == "" {
		return truncateToDate(time.Now()), nil
	}
	return parseToday(value)
}
