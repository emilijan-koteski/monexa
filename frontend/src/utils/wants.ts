import { CategoryType } from '../enums/CategoryType';
import type { Category } from '../types/models';
import type { CategoryStatItem, CategoryStatistics } from '../types/responses';
import { fromCents, toCents } from './groups';

export interface WantsSummary {
  total: number;
  wants: number;
  marked: CategoryStatItem[];
  unmarked: CategoryStatItem[];
}

/** Tells whether something in the chosen category can be a want. Only income cannot; as long as nothing is chosen it can. */
export const canBeWant = (categories: Category[] | undefined, categoryId: number): boolean =>
  categories?.find(({ id }) => id === categoryId)?.type !== CategoryType.INCOME;

const byWantAmount = (a: CategoryStatItem, b: CategoryStatItem): number =>
  b.wantAmount - a.wantAmount || b.totalAmount - a.totalAmount || a.categoryName.localeCompare(b.categoryName);

/** Adds up amounts in whole cents, so that totals built from the same categories always agree. */
const sumAmounts = (amounts: number[]): number => fromCents(amounts.reduce((cents, amount) => cents + toCents(amount), 0));

/** The category when it has expenses in the period, so not when it is gone or has become income. */
export const findExpenseCategory = ({ categories }: CategoryStatistics, id: number): CategoryStatItem | undefined =>
  categories.find(({ categoryId, categoryType, recordCount }) => categoryId === id && categoryType === CategoryType.EXPENSE && recordCount > 0);

/** Splits the expense categories of a period into those with and those without wants, the largest amounts first. */
export function summarizeWants({ categories }: CategoryStatistics): WantsSummary {
  const used = categories.filter(({ categoryType, recordCount }) => categoryType === CategoryType.EXPENSE && recordCount > 0).sort(byWantAmount);
  const marked = used.filter(({ wantCount }) => wantCount > 0);
  return {
    total: sumAmounts(used.map(({ totalAmount }) => totalAmount)),
    wants: sumAmounts(marked.map(({ wantAmount }) => wantAmount)),
    marked,
    unmarked: used.filter((category) => !marked.includes(category)),
  };
}

/** How much of a total was wants, from 0 to 100. */
export const getWantShare = (wants: number, total: number): number => (total > 0 ? (wants / total) * 100 : 0);

/** Writes a share without a sign, never as 0 or 100 when it only rounds to them. */
export function formatShare(share: number): string {
  if (share > 0 && share < 1) return '<1';
  if (share < 100 && Math.round(share) === 100) return '>99';
  return String(Math.round(share));
}
