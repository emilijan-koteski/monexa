package models

import (
	"time"

	"github.com/emilijan-koteski/monexa/internal/models/types"
)

type Challenge struct {
	ID         uint                   `gorm:"primaryKey" json:"id"`
	CreatedAt  time.Time              `gorm:"autoCreateTime" json:"createdAt"`
	UpdatedAt  *time.Time             `gorm:"autoUpdateTime" json:"updatedAt"`
	UserID     uint                   `gorm:"not null;index" json:"userId"`
	CategoryID uint                   `gorm:"not null" json:"categoryId"`
	Period     types.BudgetPeriodType `gorm:"not null" json:"period"`
	Reminders  bool                   `gorm:"not null" json:"reminders"`
	Limits     []ChallengeLimit       `gorm:"foreignKey:ChallengeID" json:"limits"`
}
