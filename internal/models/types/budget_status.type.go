package types

type BudgetStatusType string

const (
	BudgetOK   BudgetStatusType = "OK"
	BudgetLow  BudgetStatusType = "LOW"
	BudgetOver BudgetStatusType = "OVER"
)
