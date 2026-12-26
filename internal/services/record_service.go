package services

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"github.com/emilijan-koteski/monexa/internal/requests"
	"github.com/emilijan-koteski/monexa/internal/responses"
	"github.com/emilijan-koteski/monexa/internal/utils"
	"gorm.io/gorm"
)

type RecordService struct {
	db              *gorm.DB
	settingService  *SettingService
	categoryService *CategoryService
	currencyService *CurrencyService
}

func NewRecordService(db *gorm.DB, settingService *SettingService, categoryService *CategoryService, currencyService *CurrencyService) *RecordService {
	return &RecordService{
		db:              db,
		settingService:  settingService,
		categoryService: categoryService,
		currencyService: currencyService,
	}
}

func (s *RecordService) GetByExample(ctx context.Context, example models.Record) (*models.Record, error) {
	var record models.Record
	if err := s.db.WithContext(ctx).
		Where(&example).
		First(&record).
		Error; err != nil {
		return nil, err
	}

	return &record, nil
}

func (s *RecordService) GetAll(ctx context.Context, filter requests.RecordFilterRequest) ([]models.Record, error) {
	if filter.UserID == nil || *filter.UserID == 0 {
		return []models.Record{}, errors.New("invalid user id")
	}

	var records []models.Record

	query := s.db.WithContext(ctx).Where("records.user_id = ?", *filter.UserID)

	if filter.StartDate != nil {
		query = query.Where("records.date >= ?", *filter.StartDate)
	}
	if filter.EndDate != nil {
		query = query.Where("records.date <= ?", *filter.EndDate)
	}

	if filter.CategoryID != nil && *filter.CategoryID != 0 {
		query = query.Where("records.category_id = ?", *filter.CategoryID)
	}

	if len(filter.PaymentMethodIDs) > 0 {
		query = query.Where("records.payment_method_id IN ?", filter.PaymentMethodIDs)
	}

	sortBy := "records.date"
	sortOrder := "DESC"
	if filter.SortBy != nil && (*filter.SortBy == "date" || *filter.SortBy == "amount") {
		sortBy = "records." + *filter.SortBy
	}
	if filter.SortOrder != nil && (*filter.SortOrder == "asc" || *filter.SortOrder == "desc") {
		sortOrder = strings.ToUpper(*filter.SortOrder)
	}
	query = query.Order(fmt.Sprintf("%s %s, records.id DESC", sortBy, sortOrder))

	if err := query.Find(&records).Error; err != nil {
		return nil, err
	}

	if search := newRecordSearch(filter.Search); !search.isEmpty() {
		categories, err := s.categoryService.GetAllByExample(ctx, models.Category{UserID: *filter.UserID})
		if err != nil {
			return nil, err
		}
		records = search.filter(records, categories)
	}

	if sortBy == "records.amount" && haveDifferentCurrencies(records) {
		return s.sortByConvertedAmount(ctx, *filter.UserID, records, sortOrder == "ASC")
	}

	return records, nil
}

func haveDifferentCurrencies(records []models.Record) bool {
	return slices.ContainsFunc(records, func(record models.Record) bool { return record.Currency != records[0].Currency })
}

// sortByConvertedAmount orders records in different currencies by what they are worth in the user's currency.
func (s *RecordService) sortByConvertedAmount(ctx context.Context, userID uint, records []models.Record, ascending bool) ([]models.Record, error) {
	setting, err := s.settingService.GetByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}
	converted, err := s.currencyService.ConvertRecords(ctx, records, setting.Currency)
	if err != nil {
		return nil, err
	}

	order := make([]int, len(records))
	for i := range order {
		order[i] = i
	}
	slices.SortStableFunc(order, func(a, b int) int {
		if ascending {
			return cmp.Compare(converted[a].Amount, converted[b].Amount)
		}
		return cmp.Compare(converted[b].Amount, converted[a].Amount)
	})

	sorted := make([]models.Record, len(records))
	for i, index := range order {
		sorted[i] = records[index]
	}
	return sorted, nil
}

func (s *RecordService) Create(ctx context.Context, req requests.RecordRequest) (*models.Record, error) {
	if req.UserID == nil || *req.UserID == 0 {
		return nil, errors.New("invalid user id")
	}
	if req.CategoryID == nil || *req.CategoryID == 0 {
		return nil, invalidInput("invalid category id")
	}
	if req.PaymentMethodID == nil || *req.PaymentMethodID == 0 {
		return nil, invalidInput("invalid payment method id")
	}
	if req.Date == nil {
		return nil, invalidInput("invalid date")
	}
	if req.Amount == nil || *req.Amount < utils.MinAmount {
		return nil, invalidInput("invalid amount")
	}
	if req.Currency == nil || !types.IsValidCurrencyType(*req.Currency) {
		return nil, invalidInput("invalid currency")
	}

	record := models.Record{
		UserID:          *req.UserID,
		CategoryID:      *req.CategoryID,
		PaymentMethodID: *req.PaymentMethodID,
		Amount:          *req.Amount,
		Currency:        *req.Currency,
		Date:            *req.Date,
	}

	if req.Description != nil && *req.Description != "" {
		record.Description = req.Description
	}
	if req.IsWant != nil {
		record.IsWant = *req.IsWant
	}

	if err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := ensureCategoryOwned(tx, record.UserID, record.CategoryID); err != nil {
			return err
		}
		if err := ensurePaymentMethodOwned(tx, record.UserID, record.PaymentMethodID); err != nil {
			return err
		}
		isWant, err := staysWant(tx, record.IsWant, record.CategoryID)
		if err != nil {
			return err
		}
		record.IsWant = isWant
		return tx.Create(&record).Error
	}); err != nil {
		return nil, err
	}

	return &record, nil
}

func (s *RecordService) Update(ctx context.Context, req requests.RecordRequest) (*models.Record, error) {
	if req.ID == nil || *req.ID == 0 {
		return nil, errors.New("invalid record id")
	}
	if req.UserID == nil || *req.UserID == 0 {
		return nil, errors.New("invalid user id")
	}

	record, err := s.GetByExample(ctx, models.Record{ID: *req.ID})
	if err != nil {
		return nil, err
	}

	if err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		updates, err := recordChanges(tx, record, req)
		if err != nil || len(updates) == 0 {
			return err
		}
		return tx.Model(&models.Record{}).
			Where("id = ? AND user_id = ?", record.ID, record.UserID).
			Updates(updates).Error
	}); err != nil {
		return nil, err
	}

	return s.GetByExample(ctx, models.Record{ID: record.ID})
}

// recordChanges validates the request and returns the columns it changes.
func recordChanges(tx *gorm.DB, record *models.Record, req requests.RecordRequest) (map[string]any, error) {
	managed := record.GroupExpenseShareID != nil && record.GroupSyncDetachedAt == nil
	updates := map[string]any{}
	categoryID := record.CategoryID

	if req.CategoryID != nil && *req.CategoryID != record.CategoryID {
		if err := ensureCategoryOwned(tx, *req.UserID, *req.CategoryID); err != nil {
			return nil, err
		}
		categoryID = *req.CategoryID
		updates["category_id"] = categoryID
	}
	if req.PaymentMethodID != nil && *req.PaymentMethodID != record.PaymentMethodID {
		if err := ensurePaymentMethodOwned(tx, *req.UserID, *req.PaymentMethodID); err != nil {
			return nil, err
		}
		updates["payment_method_id"] = *req.PaymentMethodID
	}
	if req.Amount != nil && utils.ToCents(*req.Amount) != utils.ToCents(record.Amount) {
		if managed {
			return nil, ErrRecordManagedByGroup
		}
		if *req.Amount < utils.MinAmount {
			return nil, invalidInput("invalid amount")
		}
		updates["amount"] = *req.Amount
	}
	if req.Currency != nil && types.IsValidCurrencyType(*req.Currency) && *req.Currency != record.Currency {
		if managed {
			return nil, ErrRecordManagedByGroup
		}
		updates["currency"] = *req.Currency
	}
	if req.Description != nil {
		if *req.Description == "" {
			updates["description"] = nil
		} else {
			updates["description"] = *req.Description
		}
	}
	isWant := record.IsWant
	if req.IsWant != nil {
		isWant = *req.IsWant
	}
	isWant, err := staysWant(tx, isWant, categoryID)
	if err != nil {
		return nil, err
	}
	if req.IsWant != nil || isWant != record.IsWant {
		updates["is_want"] = isWant
	}
	if req.Date != nil && !req.Date.Equal(record.Date) {
		if managed {
			if !sameUTCDay(*req.Date, record.Date) {
				return nil, ErrRecordManagedByGroup
			}
		} else {
			updates["date"] = *req.Date
		}
	}

	return updates, nil
}

func sameUTCDay(a, b time.Time) bool {
	ay, am, ad := a.UTC().Date()
	by, bm, bd := b.UTC().Date()
	return ay == by && am == bm && ad == bd
}

// Delete removes a record. A record synced from a shared group leaves the group untouched and is created again the next time that share syncs.
func (s *RecordService) Delete(ctx context.Context, recordID uint) error {
	return s.db.WithContext(ctx).Where("id = ?", recordID).Delete(&models.Record{}).Error
}

func (s *RecordService) IsOwner(ctx context.Context, userID uint, recordID uint) (bool, error) {
	var record models.Record
	err := s.db.WithContext(ctx).
		Select("user_id").
		Where("id = ?", recordID).
		First(&record).Error

	if err != nil {
		return false, err
	}

	return record.UserID == userID, nil
}

func (s *RecordService) GetSummary(ctx context.Context, filter requests.RecordFilterRequest) (*responses.RecordSummaryResponse, error) {
	if filter.UserID == nil || *filter.UserID == 0 {
		return nil, errors.New("invalid user id")
	}

	setting, err := s.settingService.GetByUserID(ctx, *filter.UserID)
	if err != nil {
		return nil, err
	}
	userCurrency := setting.Currency

	records, err := s.GetAll(ctx, filter)
	if err != nil {
		return nil, err
	}

	if len(records) == 0 {
		return &responses.RecordSummaryResponse{
			Amount:   0,
			Currency: userCurrency,
		}, nil
	}

	records, err = s.currencyService.ConvertRecords(ctx, records, userCurrency)
	if err != nil {
		return nil, err
	}

	categories, err := s.categoryService.GetAllByExample(ctx, models.Category{UserID: *filter.UserID})
	if err != nil {
		return nil, err
	}

	categoryTypeMap := make(map[uint]types.CategoryType, len(categories))
	for _, category := range categories {
		categoryTypeMap[category.ID] = category.Type
	}

	var totalAmount float64
	for _, record := range records {
		categoryType, exists := categoryTypeMap[record.CategoryID]
		if !exists {
			continue
		}

		if categoryType == types.Income {
			totalAmount += record.Amount
		} else if categoryType == types.Expense {
			totalAmount -= record.Amount
		}
	}

	return &responses.RecordSummaryResponse{
		Amount:   totalAmount,
		Currency: userCurrency,
	}, nil
}

func (s *RecordService) GetDescriptionSuggestions(ctx context.Context, userID uint, categoryID uint) ([]string, error) {
	if userID == 0 || categoryID == 0 {
		return []string{}, nil
	}

	var records []models.Record
	if err := s.db.WithContext(ctx).
		Select("description").
		Where("user_id = ? AND category_id = ? AND description IS NOT NULL AND description != ''", userID, categoryID).
		Order("date DESC, created_at DESC").
		Limit(20).
		Find(&records).Error; err != nil {
		return nil, err
	}

	var suggestions []string
	seen := make(map[string]bool)
	for _, r := range records {
		if r.Description != nil && *r.Description != "" && !seen[*r.Description] {
			seen[*r.Description] = true
			suggestions = append(suggestions, *r.Description)
			if len(suggestions) == 4 {
				break
			}
		}
	}

	if suggestions == nil {
		suggestions = []string{}
	}

	return suggestions, nil
}
