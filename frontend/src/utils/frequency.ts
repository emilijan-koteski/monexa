import type { TFunction } from 'i18next';
import { BudgetPeriod } from '../enums/BudgetPeriod';
import { CategoryType } from '../enums/CategoryType';
import type { PeriodComparison } from '../types/periods';
import type { CategoryStatItem } from '../types/responses';
import { formatPeriodName, periodAround } from './periods';

export interface CategoryUsage {
  count: number;
  previousCount: number;
  previousAmount: number;
}

const byFrequency = (a: CategoryStatItem, b: CategoryStatItem): number =>
  b.recordCount - a.recordCount || b.totalAmount - a.totalAmount || a.categoryName.localeCompare(b.categoryName);

/** The expense categories with records in a period, the ones used most often first. */
export const rankByFrequency = (categories: CategoryStatItem[]): CategoryStatItem[] =>
  categories.filter(({ categoryType, recordCount }) => categoryType === CategoryType.EXPENSE && recordCount > 0).sort(byFrequency);

/** How often a category was used in the compared periods, with zeros where it has no records. */
export function getCategoryUsage({ statistics, previousStatistics }: PeriodComparison, categoryId: number): CategoryUsage {
  const isSame = (item: CategoryStatItem) => item.categoryId === categoryId;
  const previous = previousStatistics.categories.find(isSame);
  return {
    count: statistics.categories.find(isSame)?.recordCount ?? 0,
    previousCount: previous?.recordCount ?? 0,
    previousAmount: previous?.totalAmount ?? 0,
  };
}

/** Writes how often something happened in the period before, e.g. "15 last month", or "15 in September" when the later period is not the current one. */
export function formatPreviousCount(times: number, { period, days, previousDays }: PeriodComparison<unknown>, today: string, language: string, t: TFunction): string {
  if (days.periodStart === periodAround(period, today).periodStart) {
    return t(`FREQUENCY_LAST_${period}`, { times });
  }
  return period === BudgetPeriod.WEEKLY
    ? t('FREQUENCY_WEEK_BEFORE', { times })
    : t('FREQUENCY_IN_PERIOD', { times, period: formatPeriodName(period, previousDays, today, language) });
}
