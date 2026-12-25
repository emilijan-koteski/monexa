package types

type BudgetPeriodType string

const (
	BudgetWeekly  BudgetPeriodType = "WEEKLY"
	BudgetMonthly BudgetPeriodType = "MONTHLY"
	BudgetYearly  BudgetPeriodType = "YEARLY"
)

func IsValidBudgetPeriodType(period BudgetPeriodType) bool {
	switch period {
	case BudgetWeekly, BudgetMonthly, BudgetYearly:
		return true
	default:
		return false
	}
}
