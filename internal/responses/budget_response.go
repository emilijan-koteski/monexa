package responses

import "github.com/emilijan-koteski/monexa/internal/models/types"

type BudgetPeriodStatus struct {
	PeriodStart string                 `json:"periodStart"`
	PeriodEnd   string                 `json:"periodEnd"`
	Limit       float64                `json:"limit"`
	Spent       float64                `json:"spent"`
	Left        float64                `json:"left"`
	PercentLeft int64                  `json:"percentLeft"`
	Status      types.BudgetStatusType `json:"status"`
}

type BudgetCurrentPeriod struct {
	BudgetPeriodStatus
	DaysLeft              int64    `json:"daysLeft"`
	SpentToday            float64  `json:"spentToday"`
	DailyAllowance        *float64 `json:"dailyAllowance"`
	AllowanceFromTomorrow bool     `json:"allowanceFromTomorrow"`
}

type BudgetResponse struct {
	ID            uint                   `json:"id"`
	Name          *string                `json:"name"`
	AllCategories bool                   `json:"allCategories"`
	CategoryIDs   []uint                 `json:"categoryIds"`
	Period        types.BudgetPeriodType `json:"period"`
	Currency      types.CurrencyType     `json:"currency"`
	Current       BudgetCurrentPeriod    `json:"current"`
}

type BudgetSeriesItem struct {
	Date  string  `json:"date"`
	Spent float64 `json:"spent"`
}

type BudgetCategorySpending struct {
	CategoryID uint    `json:"categoryId"`
	Spent      float64 `json:"spent"`
}

type BudgetSelectedPeriod struct {
	BudgetPeriodStatus
	Series     []BudgetSeriesItem       `json:"series"`
	Categories []BudgetCategorySpending `json:"categories"`
}

type BudgetDetailsResponse struct {
	BudgetResponse
	Selected BudgetSelectedPeriod `json:"selected"`
	History  []BudgetPeriodStatus `json:"history"`
}

type BudgetSuggestionPeriod struct {
	PeriodStart string  `json:"periodStart"`
	Spent       float64 `json:"spent"`
}

type BudgetSuggestionResponse struct {
	Periods []BudgetSuggestionPeriod `json:"periods"`
	Average *float64                 `json:"average"`
}
