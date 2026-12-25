package services

import (
	"slices"
	"time"

	"github.com/emilijan-koteski/monexa/internal/models/types"
)

const (
	maxHistoryPeriods       = 12
	maxYearlyHistoryPeriods = 5
	maxSuggestionPeriods    = 3
)

// budgetPeriod is one calendar week, month or year of UTC days, from start up to but not including next.
type budgetPeriod struct {
	kind  types.BudgetPeriodType
	start time.Time
	next  time.Time
}

func budgetPeriodContaining(day time.Time, kind types.BudgetPeriodType) budgetPeriod {
	switch kind {
	case types.BudgetWeekly:
		daysSinceMonday := (int(day.Weekday()) + 6) % 7
		monday := day.AddDate(0, 0, -daysSinceMonday)
		return budgetPeriod{kind: kind, start: monday, next: monday.AddDate(0, 0, 7)}
	case types.BudgetYearly:
		newYear := time.Date(day.Year(), time.January, 1, 0, 0, 0, 0, time.UTC)
		return budgetPeriod{kind: kind, start: newYear, next: newYear.AddDate(1, 0, 0)}
	default:
		first := time.Date(day.Year(), day.Month(), 1, 0, 0, 0, 0, time.UTC)
		return budgetPeriod{kind: kind, start: first, next: first.AddDate(0, 1, 0)}
	}
}

func (p budgetPeriod) previous() budgetPeriod {
	return budgetPeriodContaining(p.start.AddDate(0, 0, -1), p.kind)
}

func (p budgetPeriod) contains(day time.Time) bool {
	return !day.Before(p.start) && day.Before(p.next)
}

func (p budgetPeriod) days() int64 {
	return daysBetween(p.start, p.next)
}

func (p budgetPeriod) daysLeft(today time.Time) int64 {
	return daysBetween(today, p.next)
}

func (p budgetPeriod) lastDay() time.Time {
	return p.next.AddDate(0, 0, -1)
}

func daysBetween(from, until time.Time) int64 {
	return int64(until.Sub(from) / (24 * time.Hour))
}

func formatDay(day time.Time) string {
	return day.Format(time.DateOnly)
}

// historyPeriods returns the current period and the ones before it, newest first, back to the period of the user's first record at most.
func historyPeriods(current budgetPeriod, firstRecordDay time.Time) []budgetPeriod {
	limit := maxHistoryPeriods
	if current.kind == types.BudgetYearly {
		limit = maxYearlyHistoryPeriods
	}
	periods := []budgetPeriod{current}
	for period := current.previous(); len(periods) < limit && period.next.After(firstRecordDay); period = period.previous() {
		periods = append(periods, period)
	}
	return periods
}

// suggestionPeriods returns the latest full periods before the current one, oldest first, leaving out those that began before the user's first record.
func suggestionPeriods(current budgetPeriod, firstRecordDay time.Time) []budgetPeriod {
	var periods []budgetPeriod
	for period := current.previous(); len(periods) < maxSuggestionPeriods && !period.start.Before(firstRecordDay); period = period.previous() {
		periods = append(periods, period)
	}
	slices.Reverse(periods)
	return periods
}
