import { format } from 'date-fns';
import type { TFunction } from 'i18next';
import { BudgetPeriod } from '../enums/BudgetPeriod';
import type { Budget, BudgetPeriodStatus, BudgetSeriesPoint } from '../types/budgets';
import type { Category } from '../types/models';
import { formatCurrencyAmount } from './currency';
import { fromApiDay } from './date';
import { dateLocale, fromCents, toCents } from './groups';

const SMALLEST_ROUNDED_AMOUNT = 10;
const SUGGESTION_DIGITS = 2;

/** The categories a budget was made for, in the order of its ids; empty when it covers all expenses. */
export const getBudgetCategories = (budget: Pick<Budget, 'categoryIds'>, categories: Category[]): Category[] =>
  budget.categoryIds.flatMap((id) => categories.find((category) => category.id === id) ?? []);

export function getBudgetTitle(budget: Pick<Budget, 'name' | 'allCategories' | 'categoryIds'>, categories: Category[], t: TFunction): string {
  if (budget.name) return budget.name;
  if (budget.allCategories) return t('BUDGET_ALL_EXPENSES');
  return getBudgetCategories(budget, categories).map((category) => category.name).join(', ');
}

/** Stacks the colours in equal parts with hard edges, for the strip beside a budget. */
export function stripeGradient(colors: string[]): string {
  const share = 100 / colors.length;
  const segments = colors.map((color, index) => `${color} ${index * share}% ${(index + 1) * share}%`);
  return `linear-gradient(${segments.join(', ')})`;
}

const formatSignedAmount = (amount: number, currency: string, decimals?: number): string =>
  `${amount < 0 ? '-' : ''}${formatCurrencyAmount(Math.abs(amount), currency, decimals)}`;

/** Drops the cents where there is little room, except from small amounts, where they matter. */
export const formatRoundedAmount = (amount: number, currency: string): string =>
  formatSignedAmount(amount, currency, Math.abs(amount) < SMALLEST_ROUNDED_AMOUNT && !Number.isInteger(amount) ? undefined : 0);

/** Rounds a daily amount down, so that spending it every day never goes over the budget. */
export const formatDailyAmount = (amount: number, currency: string): string =>
  formatRoundedAmount(amount < SMALLEST_ROUNDED_AMOUNT ? amount : Math.floor(amount), currency);

/** Shows cents only when there are any. */
export const formatExactAmount = (amount: number, currency: string): string =>
  formatSignedAmount(amount, currency, Number.isInteger(amount) ? 0 : undefined);

/** Rounds an average to an amount that a person would choose, such as 7,153 to 7,200. */
export const roundSuggestedAmount = (amount: number): number =>
  Number(Number(amount.toPrecision(SUGGESTION_DIGITS)).toFixed(2));

/** What was left after each day or month, up to today or to the last later record; null where nothing has happened yet. */
export function remainingAmounts(limit: number, series: BudgetSeriesPoint[], today: string): (number | null)[] {
  const lastShown = series.reduce((last, { date, spent }, index) => (date <= today || spent > 0 ? index : last), -1);
  let spentCents = 0;
  return series.map(({ spent }, index) => {
    spentCents += toCents(spent);
    return index <= lastShown ? fromCents(toCents(limit) - spentCents) : null;
  });
}

/** Link to a category's records on exactly the days of a period. */
export const categoryRecordsPath = (categoryId: number, { periodStart, periodEnd }: BudgetPeriodStatus): string => {
  const params = new URLSearchParams({ startDate: `${periodStart}T00:00:00Z`, endDate: `${periodEnd}T23:59:59Z` });
  return `/categories/${categoryId}?${params}`;
};

const formatDays = (start: Date, end: Date, monthPattern: string, today: Date, language: string): string => {
  const locale = dateLocale(language);
  const yearPattern = end.getFullYear() === today.getFullYear() ? '' : ' yyyy';
  const lastDay = format(end, `d ${monthPattern}${yearPattern}`, { locale });
  return start.getMonth() === end.getMonth()
    ? `${format(start, 'd')}–${lastDay}`
    : `${format(start, `d ${monthPattern}`, { locale })} – ${lastDay}`;
};

/** Writes the days of a period, e.g. "1–31 December" or "28 December – 3 January 2027"; a year is written as "2026". */
export function formatBudgetDates(period: BudgetPeriod, { periodStart, periodEnd }: BudgetPeriodStatus, today: string, language: string): string {
  return period === BudgetPeriod.YEARLY
    ? periodStart.slice(0, 4)
    : formatDays(fromApiDay(periodStart), fromApiDay(periodEnd), 'MMMM', fromApiDay(today), language);
}

/** Names a period in a few characters, e.g. "December", "21–27 Dec" or "2026". */
export function formatBudgetPeriodName(period: BudgetPeriod, status: BudgetPeriodStatus, today: string, language: string): string {
  const start = fromApiDay(status.periodStart);
  switch (period) {
    case BudgetPeriod.WEEKLY:
      return formatDays(start, fromApiDay(status.periodEnd), 'MMM', fromApiDay(today), language);
    case BudgetPeriod.MONTHLY:
      return format(start, status.periodStart.slice(0, 4) === today.slice(0, 4) ? 'LLLL' : 'LLLL yyyy', { locale: dateLocale(language) });
    case BudgetPeriod.YEARLY:
      return status.periodStart.slice(0, 4);
  }
}
