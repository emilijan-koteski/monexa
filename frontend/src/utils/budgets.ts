import type { TFunction } from 'i18next';
import type { Budget, BudgetSeriesPoint } from '../types/budgets';
import type { Category } from '../types/models';
import { formatCurrencyAmount } from './currency';
import { fromCents, toCents } from './groups';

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
  formatSignedAmount(amount, currency, Number.isInteger(fromCents(toCents(amount))) ? 0 : undefined);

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
