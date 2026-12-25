package responses

import "github.com/emilijan-koteski/monexa/internal/models/types"

type ChallengePeriod struct {
	PeriodStart string                     `json:"periodStart"`
	PeriodEnd   string                     `json:"periodEnd"`
	Count       int64                      `json:"count"`
	Limit       *int64                     `json:"limit"`
	Left        *int64                     `json:"left"`
	Status      *types.ChallengeStatusType `json:"status"`
}

type ChallengeCurrentPeriod struct {
	ChallengePeriod
	DaysLeft int64 `json:"daysLeft"`
}

type ChallengeResponse struct {
	ID         uint                   `json:"id"`
	CategoryID uint                   `json:"categoryId"`
	Period     types.BudgetPeriodType `json:"period"`
	Reminders  bool                   `json:"reminders"`
	Current    ChallengeCurrentPeriod `json:"current"`
}

type ChallengeResults struct {
	Finished int64 `json:"finished"`
	Kept     int64 `json:"kept"`
}

type ChallengeDetailsResponse struct {
	ChallengeResponse
	StartedOn string            `json:"startedOn"`
	History   []ChallengePeriod `json:"history"`
	Results   ChallengeResults  `json:"results"`
}
