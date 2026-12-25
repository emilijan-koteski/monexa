package models

import "time"

type BudgetLimit struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	BudgetID      uint      `gorm:"not null" json:"budgetId"`
	Amount        float64   `gorm:"type:numeric(14,2);not null" json:"amount"`
	EffectiveFrom time.Time `gorm:"type:date;not null" json:"effectiveFrom"`
}
