import { BudgetPeriod } from '../enums/BudgetPeriod.ts';
import { BudgetStatus } from '../enums/BudgetStatus.ts';
import type { PeriodDays } from './periods.ts';

export interface BudgetScope {
  allCategories: boolean;
  categoryIds: number[];
}

export interface BudgetPeriodStatus extends PeriodDays {
  limit: number;
  spent: number;
  left: number;
  percentLeft: number;
  status: BudgetStatus;
}

export interface CurrentBudgetPeriod extends BudgetPeriodStatus {
  daysLeft: number;
  spentToday: number;
  dailyAllowance: number | null;
  allowanceFromTomorrow: boolean;
}

export interface Budget extends BudgetScope {
  id: number;
  name: string | null;
  period: BudgetPeriod;
  currency: string;
  current: CurrentBudgetPeriod;
}

export interface BudgetSeriesPoint {
  date: string;
  spent: number;
}

export interface BudgetCategorySpending {
  categoryId: number;
  spent: number;
}

export interface SelectedBudgetPeriod extends BudgetPeriodStatus {
  series: BudgetSeriesPoint[];
  categories: BudgetCategorySpending[];
}

export interface BudgetDetails extends Budget {
  selected: SelectedBudgetPeriod;
  history: BudgetPeriodStatus[];
}

export interface BudgetSuggestion {
  periods: { periodStart: string; spent: number }[];
  average: number | null;
}

export interface CreateBudgetRequest extends BudgetScope {
  name?: string;
  period: BudgetPeriod;
  currency: string;
  amount: number;
}

export interface UpdateBudgetRequest extends Partial<BudgetScope> {
  name?: string;
  amount?: number;
}
