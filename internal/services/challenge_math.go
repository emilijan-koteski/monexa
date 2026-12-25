package services

import (
	"time"

	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"github.com/emilijan-koteski/monexa/internal/responses"
	"github.com/emilijan-koteski/monexa/internal/utils"
)

// categoryDay is how many expenses a category has on one UTC day.
type categoryDay struct {
	CategoryID uint
	Day        time.Time
	Expenses   int64
}

func countExpenses(days []categoryDay, categoryID uint, period budgetPeriod) int64 {
	var count int64
	for _, day := range days {
		if day.CategoryID == categoryID && period.contains(day.Day) {
			count += day.Expenses
		}
	}
	return count
}

// challengeStart returns the first day of the first period with a limit.
// The current period always has one, also on a device whose date is behind that of the device that created the challenge.
func challengeStart(limits []models.ChallengeLimit, current budgetPeriod) time.Time {
	return earlierOf(limits[0].EffectiveFrom, current.start)
}

func earlierOf(a, b time.Time) time.Time {
	if b.Before(a) {
		return b
	}
	return a
}

// maxCountInForce returns the limit at the start of a period, and the first limit when the period is before it.
func maxCountInForce(limits []models.ChallengeLimit, periodStart time.Time) int64 {
	inForce := limits[0]
	for _, limit := range limits[1:] {
		if !limit.EffectiveFrom.After(periodStart) {
			inForce = limit
		}
	}
	return inForce.MaxCount
}

func challengeStatus(left int64) types.ChallengeStatusType {
	switch {
	case left < 0:
		return types.ChallengeOver
	case left == 0:
		return types.ChallengeReached
	default:
		return types.ChallengeOK
	}
}

// challengePeriod leaves the limit, what is left and the status empty for a period before the challenge started.
func challengePeriod(challenge models.Challenge, days []categoryDay, period budgetPeriod, startedOn time.Time) responses.ChallengePeriod {
	result := responses.ChallengePeriod{
		PeriodStart: formatDay(period.start),
		PeriodEnd:   formatDay(period.lastDay()),
		Count:       countExpenses(days, challenge.CategoryID, period),
	}
	if period.start.Before(startedOn) {
		return result
	}
	limit := maxCountInForce(challenge.Limits, period.start)
	left := limit - result.Count
	result.Limit, result.Left, result.Status = &limit, &left, utils.Ptr(challengeStatus(left))
	return result
}

func challengeResponse(challenge models.Challenge, days []categoryDay, today time.Time) responses.ChallengeResponse {
	current := budgetPeriodContaining(today, challenge.Period)
	return responses.ChallengeResponse{
		ID:         challenge.ID,
		CategoryID: challenge.CategoryID,
		Period:     challenge.Period,
		Reminders:  challenge.Reminders,
		Current: responses.ChallengeCurrentPeriod{
			ChallengePeriod: challengePeriod(challenge, days, current, current.start),
			DaysLeft:        current.daysLeft(today),
		},
	}
}

func challengeDetailsResponse(challenge models.Challenge, days []categoryDay, history []budgetPeriod, startedOn, today time.Time) *responses.ChallengeDetailsResponse {
	details := &responses.ChallengeDetailsResponse{
		ChallengeResponse: challengeResponse(challenge, days, today),
		StartedOn:         formatDay(startedOn),
		History:           make([]responses.ChallengePeriod, 0, len(history)),
		Results:           challengeResults(challenge, days, budgetPeriodContaining(today, challenge.Period), startedOn),
	}
	for _, period := range history {
		details.History = append(details.History, challengePeriod(challenge, days, period, startedOn))
	}
	return details
}

// challengeResults counts every finished period since the challenge started, however long ago that was.
func challengeResults(challenge models.Challenge, days []categoryDay, current budgetPeriod, startedOn time.Time) responses.ChallengeResults {
	var results responses.ChallengeResults
	for period := current.previous(); !period.start.Before(startedOn); period = period.previous() {
		results.Finished++
		if countExpenses(days, challenge.CategoryID, period) <= maxCountInForce(challenge.Limits, period.start) {
			results.Kept++
		}
	}
	return results
}
