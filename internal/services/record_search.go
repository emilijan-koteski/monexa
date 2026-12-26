package services

import (
	"regexp"
	"strconv"
	"strings"

	"github.com/emilijan-koteski/monexa/internal/models"
)

var typedAmount = regexp.MustCompile(`^\d+(\.\d*)?$`)

// recordSearch is what the user typed to find records, the same for lists of records and for statistics.
type recordSearch struct {
	text   string
	amount string
}

// newRecordSearch ignores spaces around the text and, in an amount, the commas between thousands.
func newRecordSearch(typed *string) recordSearch {
	if typed == nil {
		return recordSearch{}
	}
	search := recordSearch{text: strings.ToLower(strings.TrimSpace(*typed))}
	if amount := strings.ReplaceAll(search.text, ",", ""); typedAmount.MatchString(amount) {
		search.amount = amount
	}
	return search
}

func (s recordSearch) isEmpty() bool {
	return s.text == ""
}

// matches reports whether the category name, place or description contains the text, or the amount starts with it.
func (s recordSearch) matches(record models.Record, categoryName string) bool {
	if strings.Contains(strings.ToLower(categoryName), s.text) {
		return true
	}
	for _, text := range []*string{record.Place, record.Description} {
		if text != nil && strings.Contains(strings.ToLower(*text), s.text) {
			return true
		}
	}
	return s.amount != "" && strings.HasPrefix(strconv.FormatFloat(record.Amount, 'f', 2, 64), s.amount)
}

// filter keeps the records that match; an empty search keeps all of them.
func (s recordSearch) filter(records []models.Record, categories []models.Category) []models.Record {
	if s.isEmpty() {
		return records
	}
	names := make(map[uint]string, len(categories))
	for _, category := range categories {
		names[category.ID] = category.Name
	}
	found := make([]models.Record, 0, len(records))
	for _, record := range records {
		if s.matches(record, names[record.CategoryID]) {
			found = append(found, record)
		}
	}
	return found
}
