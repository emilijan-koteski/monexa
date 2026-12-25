package requests

import "github.com/emilijan-koteski/monexa/internal/models/types"

type ChallengeRequest struct {
	Today      string                 `json:"today"`
	CategoryID uint                   `json:"categoryId"`
	Period     types.BudgetPeriodType `json:"period"`
	Limit      *int64                 `json:"limit"`
	Reminders  *bool                  `json:"reminders"`
}

type ChallengeReadRequest struct {
	Today string `query:"today"`
}
