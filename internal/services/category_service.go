package services

import (
	"context"
	"errors"
	"fmt"
	"sort"

	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"github.com/emilijan-koteski/monexa/internal/requests"
	"github.com/emilijan-koteski/monexa/internal/responses"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type CategoryService struct {
	db              *gorm.DB
	settingService  *SettingService
	currencyService *CurrencyService
}

func NewCategoryService(db *gorm.DB, settingService *SettingService, currencyService *CurrencyService) *CategoryService {
	return &CategoryService{
		db:              db,
		settingService:  settingService,
		currencyService: currencyService,
	}
}

func (s *CategoryService) GetByExample(ctx context.Context, example models.Category) (*models.Category, error) {
	var category models.Category
	if err := s.db.WithContext(ctx).
		Where(&example).
		First(&category).
		Error; err != nil {
		return nil, err
	}

	return &category, nil
}

func (s *CategoryService) GetAllByExample(ctx context.Context, example models.Category) ([]models.Category, error) {
	var categories []models.Category
	if err := s.db.WithContext(ctx).
		Where(&example).
		Scopes(inUserOrder).
		Find(&categories).
		Error; err != nil {
		return nil, err
	}

	return categories, nil
}

func (s *CategoryService) Create(ctx context.Context, req requests.CategoryRequest) (*models.Category, error) {
	if req.UserID == nil || *req.UserID == 0 {
		return nil, errors.New("invalid user id")
	}
	if req.Name == nil || *req.Name == "" {
		return nil, invalidInput("invalid name")
	}
	if req.Type == nil || !types.IsValidCategoryType(*req.Type) {
		return nil, invalidInput("invalid type")
	}

	position, err := nextPosition(s.db.WithContext(ctx), &models.Category{}, *req.UserID)
	if err != nil {
		return nil, err
	}

	category := models.Category{
		UserID:   *req.UserID,
		Name:     *req.Name,
		Type:     *req.Type,
		Position: position,
	}

	if req.Description != nil && *req.Description != "" {
		category.Description = req.Description
	}

	if req.Color != nil && *req.Color != "" {
		category.Color = req.Color
	}

	if err := s.db.WithContext(ctx).Create(&category).Error; err != nil {
		return nil, err
	}

	return &category, nil
}

func (s *CategoryService) Update(ctx context.Context, req requests.CategoryRequest) (*models.Category, error) {
	if req.ID == nil || *req.ID == 0 {
		return nil, invalidInput("invalid category id")
	}
	if req.UserID == nil || *req.UserID == 0 {
		return nil, errors.New("invalid user id")
	}

	var category models.Category
	if err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&category, *req.ID).Error; err != nil {
			return err
		}
		wasExpense := category.Type == types.Expense
		applyCategoryChanges(&category, req)
		if wasExpense && category.Type != types.Expense {
			if err := ensureNotNeededAsExpense(tx, category.ID); err != nil {
				return err
			}
			if err := tx.Model(&models.Record{}).Where("category_id = ? AND is_want", category.ID).Update("is_want", false).Error; err != nil {
				return fmt.Errorf("failed to clear want marks: %w", err)
			}
		}
		return tx.Save(&category).Error
	}); err != nil {
		return nil, err
	}

	return &category, nil
}

func applyCategoryChanges(category *models.Category, req requests.CategoryRequest) {
	if req.Name != nil && *req.Name != "" {
		category.Name = *req.Name
	}
	if req.Type != nil && types.IsValidCategoryType(*req.Type) {
		category.Type = *req.Type
	}
	if req.Description != nil {
		if *req.Description == "" {
			category.Description = nil
		} else {
			category.Description = req.Description
		}
	}
	if req.Color != nil {
		if *req.Color == "" {
			category.Color = nil
		} else {
			category.Color = req.Color
		}
	}
}

// SaveOrder arranges the user's categories and returns all of them in the new order.
func (s *CategoryService) SaveOrder(ctx context.Context, userID uint, ids []uint) ([]models.Category, error) {
	if err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		return saveUserOrder(tx, &models.Category{}, userID, ids)
	}); err != nil {
		return nil, err
	}
	return s.GetAllByExample(ctx, models.Category{UserID: userID})
}

func (s *CategoryService) Delete(ctx context.Context, userID uint, categoryID uint) error {
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockBudgetOwner(tx, userID); err != nil {
			return err
		}
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Select("id").First(&models.Category{}, categoryID).Error; err != nil {
			return err
		}
		if err := ensureNotReferenced(tx, "category", categoryReferences, categoryID); err != nil {
			return err
		}
		if err := removeCategoryFromBudgets(tx, userID, categoryID); err != nil {
			return err
		}
		if err := tx.Where("category_id = ?", categoryID).Delete(&models.Challenge{}).Error; err != nil {
			return fmt.Errorf("failed to delete challenges: %w", err)
		}
		return tx.Delete(&models.Category{}, categoryID).Error
	})
}

func (s *CategoryService) IsOwner(ctx context.Context, userID uint, categoryID uint) (bool, error) {
	var category models.Category
	err := s.db.WithContext(ctx).
		Select("user_id").
		Where("id = ?", categoryID).
		First(&category).Error

	if err != nil {
		return false, err
	}

	return category.UserID == userID, nil
}

func (s *CategoryService) GetStatistics(ctx context.Context, req requests.CategoryStatisticsRequest) (*responses.CategoryStatisticsResponse, error) {
	if req.UserID == nil || *req.UserID == 0 {
		return nil, errors.New("invalid user id")
	}

	setting, err := s.settingService.GetByUserID(ctx, *req.UserID)
	if err != nil {
		return nil, fmt.Errorf("failed to get user settings: %w", err)
	}
	userCurrency := setting.Currency

	categories, err := s.GetAllByExample(ctx, models.Category{UserID: *req.UserID})
	if err != nil {
		return nil, fmt.Errorf("failed to get categories: %w", err)
	}

	categoryMap := make(map[uint]models.Category, len(categories))
	for _, cat := range categories {
		categoryMap[cat.ID] = cat
	}

	query := s.db.WithContext(ctx).Model(&models.Record{}).Where("user_id = ?", *req.UserID)

	if req.StartDate != nil {
		query = query.Where("date >= ?", *req.StartDate)
	}
	if req.EndDate != nil {
		query = query.Where("date <= ?", *req.EndDate)
	}

	if len(req.PaymentMethodIDs) > 0 {
		query = query.Where("payment_method_id IN ?", req.PaymentMethodIDs)
	}

	var records []models.Record
	if err := query.Find(&records).Error; err != nil {
		return nil, fmt.Errorf("failed to get records: %w", err)
	}

	if len(records) == 0 {
		return &responses.CategoryStatisticsResponse{
			TotalIncome:  0,
			TotalExpense: 0,
			NetBalance:   0,
			Currency:     userCurrency,
			Categories:   []responses.CategoryStatItem{},
		}, nil
	}

	records = atPlace(newRecordSearch(req.Search).filter(records, categories), req.Place)
	records, err = s.currencyService.ConvertRecords(ctx, records, userCurrency)
	if err != nil {
		return nil, err
	}

	type categoryAggregation struct {
		totalAmount float64
		recordCount int
		wantAmount  float64
		wantCount   int
	}
	aggregations := make(map[uint]*categoryAggregation)

	var totalIncome, totalExpense float64

	for _, record := range records {
		category, exists := categoryMap[record.CategoryID]
		if !exists {
			continue
		}

		if _, exists := aggregations[record.CategoryID]; !exists {
			aggregations[record.CategoryID] = &categoryAggregation{}
		}

		aggregations[record.CategoryID].totalAmount += record.Amount
		aggregations[record.CategoryID].recordCount++

		if category.Type == types.Income {
			totalIncome += record.Amount
		} else if category.Type == types.Expense {
			totalExpense += record.Amount
			if record.IsWant {
				aggregations[record.CategoryID].wantAmount += record.Amount
				aggregations[record.CategoryID].wantCount++
			}
		}
	}

	categoryStats := make([]responses.CategoryStatItem, 0, len(aggregations))
	for categoryID, agg := range aggregations {
		category := categoryMap[categoryID]
		categoryStats = append(categoryStats, responses.CategoryStatItem{
			CategoryID:   categoryID,
			CategoryName: category.Name,
			CategoryType: category.Type,
			Color:        category.Color,
			RecordCount:  agg.recordCount,
			TotalAmount:  agg.totalAmount,
			WantCount:    agg.wantCount,
			WantAmount:   agg.wantAmount,
		})
	}

	sort.Slice(categoryStats, func(i, j int) bool {
		if categoryStats[i].CategoryType != categoryStats[j].CategoryType {
			return categoryStats[i].CategoryType == types.Expense
		}
		if categoryStats[i].TotalAmount != categoryStats[j].TotalAmount {
			return categoryStats[i].TotalAmount > categoryStats[j].TotalAmount
		}
		return categoryStats[i].CategoryID < categoryStats[j].CategoryID
	})

	return &responses.CategoryStatisticsResponse{
		TotalIncome:  totalIncome,
		TotalExpense: totalExpense,
		NetBalance:   totalIncome - totalExpense,
		Currency:     userCurrency,
		Categories:   categoryStats,
	}, nil
}
