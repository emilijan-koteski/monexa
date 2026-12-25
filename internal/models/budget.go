package models

import (
	"time"

	"github.com/emilijan-koteski/monexa/internal/models/types"
)

type Budget struct {
	ID            uint                   `gorm:"primaryKey" json:"id"`
	CreatedAt     time.Time              `gorm:"autoCreateTime" json:"createdAt"`
	UpdatedAt     *time.Time             `gorm:"autoUpdateTime" json:"updatedAt"`
	UserID        uint                   `gorm:"not null;index" json:"userId"`
	Name          *string                `json:"name"`
	AllCategories bool                   `gorm:"not null" json:"allCategories"`
	Period        types.BudgetPeriodType `gorm:"not null" json:"period"`
	Currency      types.CurrencyType     `gorm:"not null" json:"currency"`
	Categories    []BudgetCategory       `gorm:"foreignKey:BudgetID" json:"categories"`
	Limits        []BudgetLimit          `gorm:"foreignKey:BudgetID" json:"limits"`
}
