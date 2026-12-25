import { BudgetPeriod } from '../enums/BudgetPeriod.ts';
import type { CategoryStatistics } from './responses.ts';

export interface PeriodDays {
  periodStart: string;
  periodEnd: string;
}

/** What was spent in each category in a period and in the one before it. */
export interface PeriodComparison {
  period: BudgetPeriod;
  days: PeriodDays;
  statistics: CategoryStatistics;
  previousDays: PeriodDays;
  previousStatistics: CategoryStatistics;
}
