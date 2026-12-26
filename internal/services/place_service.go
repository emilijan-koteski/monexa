package services

import (
	"cmp"
	"context"
	"fmt"
	"slices"
	"time"

	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"github.com/emilijan-koteski/monexa/internal/requests"
	"github.com/emilijan-koteski/monexa/internal/responses"
	"gorm.io/gorm"
)

type PlaceService struct {
	db              *gorm.DB
	recordService   *RecordService
	categoryService *CategoryService
	settingService  *SettingService
	currencyService *CurrencyService
}

func NewPlaceService(db *gorm.DB, recordService *RecordService, categoryService *CategoryService, settingService *SettingService, currencyService *CurrencyService) *PlaceService {
	return &PlaceService{db: db, recordService: recordService, categoryService: categoryService, settingService: settingService, currencyService: currencyService}
}

// loadPlaces returns every place on the user's records once, whatever the case it was typed in.
func loadPlaces(tx *gorm.DB, userID uint) ([]textUse, error) {
	return loadTextUses(tx.Where("user_id = ?", userID), "place", time.Now().Add(-suggestionWindow))
}

// placeSpellings knows how users write their places and reads those of each user only once.
type placeSpellings struct {
	tx     *gorm.DB
	byUser map[uint]map[string]string
}

func newPlaceSpellings(tx *gorm.DB) *placeSpellings {
	return &placeSpellings{tx: tx, byUser: map[uint]map[string]string{}}
}

// usual writes a place the way the user wrote it last, so "vero" joins "Vero".
func (s *placeSpellings) usual(userID uint, place *string) (*string, error) {
	if place == nil {
		return nil, nil
	}
	known, loaded := s.byUser[userID]
	if !loaded {
		uses, err := loadPlaces(s.tx, userID)
		if err != nil {
			return nil, err
		}
		known = make(map[string]string, len(uses))
		for _, use := range uses {
			known[textKey(use.Text)] = use.Text
		}
		s.byUser[userID] = known
	}
	spelling, isKnown := known[textKey(*place)]
	if !isKnown {
		known[textKey(*place)] = *place
		return place, nil
	}
	return &spelling, nil
}

func usualSpelling(tx *gorm.DB, userID uint, place *string) (*string, error) {
	return newPlaceSpellings(tx).usual(userID, place)
}

// changedPlace returns the place to save over the current one. A change of case alone is kept, because it corrects the spelling.
func changedPlace(tx *gorm.DB, userID uint, current, typed *string) (*string, error) {
	place, err := cleanPlace(typed)
	if err != nil {
		return nil, invalidInput(err.Error())
	}
	if sameText(place, current) {
		return place, nil
	}
	return usualSpelling(tx, userID, place)
}

// atPlace keeps the records of one place; without a place it keeps all of them.
func atPlace(records []models.Record, place *string) []models.Record {
	if place == nil || textKey(*place) == "" {
		return records
	}
	return slices.DeleteFunc(records, func(record models.Record) bool { return !sameText(record.Place, place) })
}

// GetAll returns the user's places, the ones used most often lately first.
func (s *PlaceService) GetAll(ctx context.Context, userID uint) ([]string, error) {
	places, err := loadPlaces(s.db.WithContext(ctx), userID)
	if err != nil {
		return nil, err
	}
	return mostUsed(places, len(places)), nil
}

// GetStatistics adds up the records of each place in the user's currency: those of one category, or else all expenses.
func (s *PlaceService) GetStatistics(ctx context.Context, filter requests.RecordFilterRequest) (*responses.PlaceStatisticsResponse, error) {
	filter.SortBy, filter.SortOrder = nil, nil
	allCategories := filter.CategoryID == nil || *filter.CategoryID == 0
	records, err := s.recordService.GetAll(ctx, filter)
	if err != nil {
		return nil, fmt.Errorf("failed to get records: %w", err)
	}
	if allCategories {
		records, err = s.onlyExpenses(ctx, *filter.UserID, records)
		if err != nil {
			return nil, err
		}
	}

	setting, err := s.settingService.GetByUserID(ctx, *filter.UserID)
	if err != nil {
		return nil, fmt.Errorf("failed to get user settings: %w", err)
	}
	records, err = s.currencyService.ConvertRecords(ctx, records, setting.Currency)
	if err != nil {
		return nil, err
	}

	statistics := sumPerPlace(records)
	statistics.Currency = setting.Currency
	return statistics, nil
}

func (s *PlaceService) onlyExpenses(ctx context.Context, userID uint, records []models.Record) ([]models.Record, error) {
	categories, err := s.categoryService.GetAllByExample(ctx, models.Category{UserID: userID, Type: types.Expense})
	if err != nil {
		return nil, fmt.Errorf("failed to get categories: %w", err)
	}
	isExpense := make(map[uint]bool, len(categories))
	for _, category := range categories {
		isExpense[category.ID] = true
	}
	return slices.DeleteFunc(records, func(record models.Record) bool { return !isExpense[record.CategoryID] }), nil
}

// sumPerPlace expects the newest record first, because that one decides how the place is written.
func sumPerPlace(records []models.Record) *responses.PlaceStatisticsResponse {
	statistics := &responses.PlaceStatisticsResponse{Places: []responses.PlaceStatItem{}}
	positions := map[string]int{}
	for _, record := range records {
		statistics.TotalAmount += record.Amount
		if record.Place == nil {
			statistics.WithoutPlace.RecordCount++
			statistics.WithoutPlace.TotalAmount += record.Amount
			continue
		}
		key := textKey(*record.Place)
		position, known := positions[key]
		if !known {
			position = len(statistics.Places)
			positions[key] = position
			statistics.Places = append(statistics.Places, responses.PlaceStatItem{Place: *record.Place})
		}
		statistics.Places[position].RecordCount++
		statistics.Places[position].TotalAmount += record.Amount
	}
	slices.SortStableFunc(statistics.Places, func(a, b responses.PlaceStatItem) int {
		return cmp.Or(cmp.Compare(b.TotalAmount, a.TotalAmount), cmp.Compare(a.Place, b.Place))
	})
	return statistics
}
