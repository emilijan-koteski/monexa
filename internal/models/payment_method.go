package models

import "gorm.io/gorm"

type PaymentMethod struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	UserID    uint           `gorm:"not null;index" json:"userId"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
	Name      string         `gorm:"not null" json:"name"`
	Position  int            `gorm:"not null;default:0" json:"-"`
}
