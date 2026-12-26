package services

import (
	"cmp"
	"fmt"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/emilijan-koteski/monexa/internal/models"
	"gorm.io/gorm"
)

const maxPlaceLength = 100

// textUse is one text people typed on records, with the last day it was used and how often it was used lately.
type textUse struct {
	Text       string
	LastUsed   time.Time
	RecentUses int
}

// textKey is the same for texts that differ only in case or spaces.
func textKey(text string) string {
	return strings.ToLower(strings.Join(strings.Fields(text), " "))
}

func sameText(a, b *string) bool {
	if a == nil || b == nil {
		return a == b
	}
	return textKey(*a) == textKey(*b)
}

// cleanDescription drops the spaces around a description; a blank one becomes nil.
func cleanDescription(description *string) *string {
	if description == nil {
		return nil
	}
	trimmed := strings.TrimSpace(*description)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}

// cleanPlace drops needless spaces from a place; a blank one becomes nil.
func cleanPlace(place *string) (*string, error) {
	if place == nil {
		return nil, nil
	}
	cleaned := strings.Join(strings.Fields(*place), " ")
	if cleaned == "" {
		return nil, nil
	}
	if utf8.RuneCountInString(cleaned) > maxPlaceLength {
		return nil, fmt.Errorf("the place can be at most %d characters", maxPlaceLength)
	}
	return &cleaned, nil
}

// loadTextUses reads the texts in one column of the records in the query, merged by textKey and in no particular order.
func loadTextUses(query *gorm.DB, column string, recentSince time.Time) ([]textUse, error) {
	var spellings []textUse
	if err := query.Model(&models.Record{}).
		Select(column+" AS text, max(date) AS last_used, count(*) FILTER (WHERE date >= ?) AS recent_uses", recentSince).
		Where(column + " IS NOT NULL").
		Group(column).
		Scan(&spellings).Error; err != nil {
		return nil, fmt.Errorf("failed to load the %ss of records: %w", column, err)
	}
	return mergeSpellings(spellings), nil
}

// mergeSpellings joins texts with the same key into one, written the way it was used last. Blank texts are left out.
func mergeSpellings(spellings []textUse) []textUse {
	positions := make(map[string]int, len(spellings))
	merged := make([]textUse, 0, len(spellings))
	for _, spelling := range spellings {
		key := textKey(spelling.Text)
		if key == "" {
			continue
		}
		spelling.Text = strings.TrimSpace(spelling.Text)
		position, known := positions[key]
		if !known {
			positions[key] = len(merged)
			merged = append(merged, spelling)
			continue
		}
		use := &merged[position]
		use.RecentUses += spelling.RecentUses
		if spelling.LastUsed.After(use.LastUsed) {
			use.Text, use.LastUsed = spelling.Text, spelling.LastUsed
		}
	}
	return merged
}

// mostUsed returns the texts used most often lately, then the ones used last.
func mostUsed(uses []textUse, limit int) []string {
	slices.SortFunc(uses, func(a, b textUse) int {
		return cmp.Or(cmp.Compare(b.RecentUses, a.RecentUses), b.LastUsed.Compare(a.LastUsed), cmp.Compare(a.Text, b.Text))
	})
	texts := make([]string, 0, min(limit, len(uses)))
	for _, use := range uses[:min(limit, len(uses))] {
		texts = append(texts, use.Text)
	}
	return texts
}
