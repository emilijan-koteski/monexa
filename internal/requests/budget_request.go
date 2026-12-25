package requests

import "github.com/emilijan-koteski/monexa/internal/models/types"

type BudgetRequest struct {
	Today         string                 `json:"today"`
	Name          *string                `json:"name"`
	AllCategories *bool                  `json:"allCategories"`
	CategoryIDs   []uint                 `json:"categoryIds"`
	Period        types.BudgetPeriodType `json:"period"`
	Currency      types.CurrencyType     `json:"currency"`
	Amount        *float64               `json:"amount"`
}

type BudgetListRequest struct {
	Today string `query:"today"`
}

type BudgetDetailsRequest struct {
	Today       string `query:"today"`
	PeriodStart string `query:"periodStart"`
}

type BudgetSuggestionRequest struct {
	Today         string                 `query:"today"`
	Period        types.BudgetPeriodType `query:"period"`
	Currency      types.CurrencyType     `query:"currency"`
	AllCategories bool                   `query:"allCategories"`
	CategoryIDs   []uint                 `query:"categoryIds"`
}
