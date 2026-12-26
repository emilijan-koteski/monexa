package responses

import "github.com/emilijan-koteski/monexa/internal/models/types"

type PlaceStatItem struct {
	Place       string  `json:"place"`
	RecordCount int     `json:"recordCount"`
	TotalAmount float64 `json:"totalAmount"`
}

type WithoutPlaceStat struct {
	RecordCount int     `json:"recordCount"`
	TotalAmount float64 `json:"totalAmount"`
}

type PlaceStatisticsResponse struct {
	Currency     types.CurrencyType `json:"currency"`
	TotalAmount  float64            `json:"totalAmount"`
	Places       []PlaceStatItem    `json:"places"`
	WithoutPlace WithoutPlaceStat   `json:"withoutPlace"`
}
