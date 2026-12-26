import { BudgetPeriod } from '../enums/BudgetPeriod.ts';
import type { CategoryStatistics } from './responses.ts';

export interface PeriodDays {
  periodStart: string;
  periodEnd: string;
}

/** The statistics of a period and of the one before it, for each category unless another kind is given. */
export interface PeriodComparison<Statistics = CategoryStatistics> {
  period: BudgetPeriod;
  days: PeriodDays;
  statistics: Statistics;
  previousDays: PeriodDays;
  previousStatistics: Statistics;
}
