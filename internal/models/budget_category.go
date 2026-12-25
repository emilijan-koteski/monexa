package models

type BudgetCategory struct {
	BudgetID   uint `gorm:"primaryKey" json:"budgetId"`
	CategoryID uint `gorm:"primaryKey;index" json:"categoryId"`
}
