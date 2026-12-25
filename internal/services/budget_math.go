package services

import (
	"cmp"
	"math"
	"slices"
	"time"

	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"github.com/emilijan-koteski/monexa/internal/responses"
	"github.com/emilijan-koteski/monexa/internal/utils"
)

const lowPercentLeft = 20

// budgetScope is what a budget covers: every expense category, or the chosen ones in ascending order.
type budgetScope struct {
	allCategories bool
	categoryIDs   []uint
}

func scopeOf(budget models.Budget) budgetScope {
	scope := budgetScope{allCategories: budget.AllCategories, categoryIDs: make([]uint, 0, len(budget.Categories))}
	for _, category := range budget.Categories {
		scope.categoryIDs = append(scope.categoryIDs, category.CategoryID)
	}
	slices.Sort(scope.categoryIDs)
	return scope
}

func (s budgetScope) equals(other budgetScope) bool {
	return s.allCategories == other.allCategories && slices.Equal(s.categoryIDs, other.categoryIDs)
}

func (s budgetScope) expensesOf(expenses []models.Record) []models.Record {
	if s.allCategories {
		return expenses
	}
	return slices.DeleteFunc(slices.Clone(expenses), func(expense models.Record) bool {
		return !slices.Contains(s.categoryIDs, expense.CategoryID)
	})
}

// spentCents adds up the expenses from one day up to but not including another, and rounds only the total.
func spentCents(expenses []models.Record, from, until time.Time) int64 {
	var total float64
	for _, expense := range expenses {
		if !expense.Date.Before(from) && expense.Date.Before(until) {
			total += expense.Amount
		}
	}
	return utils.ToCents(total)
}

// limitCents returns the limit in force at the start of a period; periods before the first limit use the first limit.
func limitCents(limits []models.BudgetLimit, periodStart time.Time) int64 {
	inForce := limits[0]
	for _, limit := range limits[1:] {
		if !limit.EffectiveFrom.After(periodStart) {
			inForce = limit
		}
	}
	return utils.ToCents(inForce.Amount)
}

func budgetStatus(period budgetPeriod, limit, left int64, today time.Time) types.BudgetStatusType {
	if left < 0 {
		return types.BudgetOver
	}
	runningLow := left > 0 && left*100 <= limit*lowPercentLeft
	if period.contains(today) && runningLow && left*period.days() < limit*period.daysLeft(today) {
		return types.BudgetLow
	}
	return types.BudgetOK
}

// percentLeft rounds to a whole percent, but shows at least 1 while anything is left.
func percentLeft(limit, left int64) int64 {
	if left <= 0 {
		return 0
	}
	return max(1, (left*200+limit)/(limit*2))
}

// dailyAllowance returns the cents to spend per day, rounded down so that they never add up to more than what is left.
// It counts from tomorrow once today's spending is above today's share.
func dailyAllowance(left, spentToday, daysLeft int64) (allowance *int64, fromTomorrow bool) {
	if left <= 0 || daysLeft == 1 {
		return nil, false
	}
	planned := (left + spentToday) / daysLeft
	if spentToday <= planned {
		return &planned, false
	}
	fromTomorrowOn := left / (daysLeft - 1)
	return &fromTomorrowOn, true
}

func budgetPeriodStatus(budget models.Budget, expenses []models.Record, period budgetPeriod, today time.Time) responses.BudgetPeriodStatus {
	limit := limitCents(budget.Limits, period.start)
	spent := spentCents(expenses, period.start, period.next)
	left := limit - spent
	return responses.BudgetPeriodStatus{
		PeriodStart: formatDay(period.start),
		PeriodEnd:   formatDay(period.lastDay()),
		Limit:       utils.FromCents(limit),
		Spent:       utils.FromCents(spent),
		Left:        utils.FromCents(left),
		PercentLeft: percentLeft(limit, left),
		Status:      budgetStatus(period, limit, left, today),
	}
}

func currentBudgetPeriod(budget models.Budget, expenses []models.Record, today time.Time) responses.BudgetCurrentPeriod {
	period := budgetPeriodContaining(today, budget.Period)
	status := budgetPeriodStatus(budget, expenses, period, today)
	spentToday := spentCents(expenses, today, today.AddDate(0, 0, 1))
	daysLeft := period.daysLeft(today)
	allowance, fromTomorrow := dailyAllowance(utils.ToCents(status.Left), spentToday, daysLeft)
	return responses.BudgetCurrentPeriod{
		BudgetPeriodStatus:    status,
		DaysLeft:              daysLeft,
		SpentToday:            utils.FromCents(spentToday),
		DailyAllowance:        centsPtrToFloat(allowance),
		AllowanceFromTomorrow: fromTomorrow,
	}
}

func budgetResponse(budget models.Budget, expenses []models.Record, today time.Time) responses.BudgetResponse {
	scope := scopeOf(budget)
	return responses.BudgetResponse{
		ID:            budget.ID,
		Name:          budget.Name,
		AllCategories: scope.allCategories,
		CategoryIDs:   scope.categoryIDs,
		Period:        budget.Period,
		Currency:      budget.Currency,
		Current:       currentBudgetPeriod(budget, scope.expensesOf(expenses), today),
	}
}

func budgetDetailsResponse(budget models.Budget, expenses []models.Record, history []budgetPeriod, selected budgetPeriod, today time.Time) *responses.BudgetDetailsResponse {
	scope := scopeOf(budget)
	inScope := scope.expensesOf(expenses)
	details := &responses.BudgetDetailsResponse{
		BudgetResponse: budgetResponse(budget, expenses, today),
		Selected: responses.BudgetSelectedPeriod{
			BudgetPeriodStatus: budgetPeriodStatus(budget, inScope, selected, today),
			Series:             budgetSeries(inScope, selected),
			Categories:         spendingByCategory(inScope, scope.categoryIDs, selected),
		},
	}
	for _, period := range history {
		details.History = append(details.History, budgetPeriodStatus(budget, inScope, period, today))
	}
	return details
}

// budgetSeries splits a period's spending into days, or months for a year. It rounds the running total, so the items always add up to the period's total.
func budgetSeries(expenses []models.Record, period budgetPeriod) []responses.BudgetSeriesItem {
	var series []responses.BudgetSeriesItem
	var counted int64
	for start := period.start; start.Before(period.next); {
		next := start.AddDate(0, 0, 1)
		if period.kind == types.BudgetYearly {
			next = start.AddDate(0, 1, 0)
		}
		runningTotal := spentCents(expenses, period.start, next)
		series = append(series, responses.BudgetSeriesItem{Date: formatDay(start), Spent: utils.FromCents(runningTotal - counted)})
		counted, start = runningTotal, next
	}
	return series
}

// spendingByCategory lists the chosen categories, or those with spending when none are chosen, by amount from high to low.
func spendingByCategory(expenses []models.Record, chosenIDs []uint, period budgetPeriod) []responses.BudgetCategorySpending {
	totals := make(map[uint]float64)
	for _, categoryID := range chosenIDs {
		totals[categoryID] = 0
	}
	for _, expense := range expenses {
		if period.contains(expense.Date) {
			totals[expense.CategoryID] += expense.Amount
		}
	}
	categories := make([]responses.BudgetCategorySpending, 0, len(totals))
	for categoryID, total := range totals {
		categories = append(categories, responses.BudgetCategorySpending{CategoryID: categoryID, Spent: utils.FromCents(utils.ToCents(total))})
	}
	slices.SortFunc(categories, func(a, b responses.BudgetCategorySpending) int {
		return cmp.Or(cmp.Compare(b.Spent, a.Spent), cmp.Compare(a.CategoryID, b.CategoryID))
	})
	return categories
}

// budgetSuggestion averages the spending of past periods, and suggests nothing when there was none.
func budgetSuggestion(expenses []models.Record, periods []budgetPeriod) *responses.BudgetSuggestionResponse {
	items := make([]responses.BudgetSuggestionPeriod, 0, len(periods))
	var total int64
	for _, period := range periods {
		spent := spentCents(expenses, period.start, period.next)
		items = append(items, responses.BudgetSuggestionPeriod{PeriodStart: formatDay(period.start), Spent: utils.FromCents(spent)})
		total += spent
	}
	if total == 0 {
		return &responses.BudgetSuggestionResponse{Periods: []responses.BudgetSuggestionPeriod{}}
	}
	average := utils.FromCents(int64(math.Round(float64(total) / float64(len(periods)))))
	return &responses.BudgetSuggestionResponse{Periods: items, Average: &average}
}
