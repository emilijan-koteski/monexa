package services

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"slices"
	"time"

	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/responses"
	"gorm.io/gorm"
)

const (
	maxSuggestions   = 5
	suggestionWindow = 90 * 24 * time.Hour
	maxUsualRecords  = 4
	minUsualUses     = 3
	usualWindow      = 60 * 24 * time.Hour
)

// enteredByHand leaves out the records that recurring expenses and shared groups create.
func enteredByHand(userID uint) func(*gorm.DB) *gorm.DB {
	return func(tx *gorm.DB) *gorm.DB {
		return tx.Where("user_id = ? AND recurring_expense_id IS NULL AND group_id IS NULL", userID)
	}
}

// GetSuggestions returns what the user usually fills in for a new record in the category.
func (s *RecordService) GetSuggestions(ctx context.Context, userID, categoryID uint) (*responses.RecordSuggestionsResponse, error) {
	inCategory := func() *gorm.DB {
		return s.db.WithContext(ctx).Scopes(enteredByHand(userID)).Where("category_id = ?", categoryID)
	}
	recentSince := time.Now().Add(-suggestionWindow)
	descriptions, err := loadTextUses(inCategory(), "description", recentSince)
	if err != nil {
		return nil, err
	}
	places, err := loadTextUses(inCategory(), "place", recentSince)
	if err != nil {
		return nil, err
	}

	suggestions := &responses.RecordSuggestionsResponse{
		Descriptions: mostUsed(descriptions, maxSuggestions),
		Places:       mostUsed(places, maxSuggestions),
	}
	var latest models.Record
	err = inCategory().Select("payment_method_id").Order("date DESC, id DESC").First(&latest).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return suggestions, nil
	}
	if err != nil {
		return nil, fmt.Errorf("failed to load the last payment method: %w", err)
	}
	suggestions.PaymentMethodID = &latest.PaymentMethodID
	return suggestions, nil
}

type usualRecordUse struct {
	CategoryID      uint
	PaymentMethodID uint
	Place           *string
	Description     *string
	Uses            int
	LastUsed        time.Time
}

// GetUsual returns what the user records again and again, most often first, so it can be filled in with one tap.
func (s *RecordService) GetUsual(ctx context.Context, userID uint) ([]responses.UsualRecordResponse, error) {
	var uses []usualRecordUse
	if err := s.db.WithContext(ctx).Model(&models.Record{}).
		Scopes(enteredByHand(userID)).
		Select("category_id, payment_method_id, place, description, count(*) AS uses, max(date) AS last_used").
		Where("date >= ?", time.Now().Add(-usualWindow)).
		Group("category_id, payment_method_id, place, description").
		Scan(&uses).Error; err != nil {
		return nil, fmt.Errorf("failed to load usual records: %w", err)
	}

	usual := make([]responses.UsualRecordResponse, 0, maxUsualRecords)
	for _, use := range mergeUsualRecords(uses) {
		if use.Uses < minUsualUses || len(usual) == maxUsualRecords {
			break
		}
		usual = append(usual, responses.UsualRecordResponse{
			CategoryID:      use.CategoryID,
			PaymentMethodID: use.PaymentMethodID,
			Place:           use.Place,
			Description:     use.Description,
		})
	}
	return usual, nil
}

// mergeUsualRecords joins uses that differ only in spelling or payment method, keeping the most frequent of each.
func mergeUsualRecords(uses []usualRecordUse) []usualRecordUse {
	mostOftenFirst := func(a, b usualRecordUse) int {
		return cmp.Or(cmp.Compare(b.Uses, a.Uses), b.LastUsed.Compare(a.LastUsed), cmp.Compare(a.CategoryID, b.CategoryID))
	}
	slices.SortFunc(uses, mostOftenFirst)

	positions := map[string]int{}
	merged := make([]usualRecordUse, 0, len(uses))
	for _, use := range uses {
		key := fmt.Sprintf("%d\n%s\n%s", use.CategoryID, optionalTextKey(use.Place), optionalTextKey(use.Description))
		position, known := positions[key]
		if !known {
			positions[key] = len(merged)
			merged = append(merged, use)
			continue
		}
		merged[position].Uses += use.Uses
		if use.LastUsed.After(merged[position].LastUsed) {
			merged[position].LastUsed = use.LastUsed
		}
	}
	slices.SortStableFunc(merged, mostOftenFirst)
	return merged
}

func optionalTextKey(text *string) string {
	if text == nil {
		return ""
	}
	return textKey(*text)
}
