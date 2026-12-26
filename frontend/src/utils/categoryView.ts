import { CategoryType } from '../enums/CategoryType';
import { CategoryView } from '../enums/CategoryView';
import type { CategorySection } from '../types/categories';
import type { CategoryStatItem } from '../types/responses';

const SECTION_ORDER = [CategoryType.EXPENSE, CategoryType.INCOME];
const SMALLEST_SHOWN_PERCENT = 0.1;

const sumAmounts = (categories: CategoryStatItem[]): number =>
  categories.reduce((sum, { totalAmount }) => sum + totalAmount, 0);

/** Splits the categories by the types in view and leaves the excluded ones out of the totals. */
export const toSections = (categories: CategoryStatItem[], view: CategoryView, excludedIds: number[]): CategorySection[] =>
  SECTION_ORDER.filter((type) => view === CategoryView.ALL || view === type).map((type) => {
    const ofType = categories.filter(({ categoryType }) => categoryType === type);
    const included = ofType.filter(({ categoryId }) => !excludedIds.includes(categoryId));
    return { type, categories: ofType, included, fullTotal: sumAmounts(ofType), total: sumAmounts(included) };
  });

/** The categories in view that the user excluded. */
export const getExcluded = (sections: CategorySection[]): CategoryStatItem[] =>
  sections.flatMap(({ categories, included }) => categories.filter((category) => !included.includes(category)));

export const countRecords = (categories: CategoryStatItem[]): number =>
  categories.reduce((sum, { recordCount }) => sum + recordCount, 0);

export const getShare = (amount: number, total: number): number => (total > 0 ? (amount / total) * 100 : 0);

/** Writes a share with one decimal, e.g. "29.6%", and never as zero when there is something. */
export const formatPercent = (share: number): string =>
  share > 0 && share < SMALLEST_SHOWN_PERCENT ? `<${SMALLEST_SHOWN_PERCENT}%` : `${share.toFixed(1)}%`;
