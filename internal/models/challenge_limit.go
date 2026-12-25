package models

import "time"

type ChallengeLimit struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	ChallengeID   uint      `gorm:"not null" json:"challengeId"`
	MaxCount      int64     `gorm:"type:integer;not null" json:"maxCount"`
	EffectiveFrom time.Time `gorm:"type:date;not null" json:"effectiveFrom"`
}
