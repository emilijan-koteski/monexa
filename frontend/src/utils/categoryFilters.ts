import type { TFunction } from 'i18next';
import { BudgetPeriod } from '../enums/BudgetPeriod';
import { CategoryView } from '../enums/CategoryView';
import { FilterPeriod } from '../enums/FilterPeriod';
import type { CategoryFilters } from '../types/categories';
import type { PaymentMethod } from '../types/models';
import type { PeriodDays } from '../types/periods';
import type { CategoryStatItem } from '../types/responses';
import { isApiDay } from './date';
import { formatDayRange, formatPeriodName, periodAround, toRecordRange, toShownDays } from './periods';

const DEFAULT_VIEW = CategoryView.EXPENSE;
const DEFAULT_PERIOD = FilterPeriod.MONTHLY;
const ID_PATTERN = /^\d+$/;

export const isCalendarPeriod = (period: FilterPeriod): period is BudgetPeriod =>
  Object.values(BudgetPeriod).some((option) => option === period);

const readIds = (value: string | null): number[] =>
  [...new Set((value ?? '').split(',').filter((id) => ID_PATTERN.test(id)).map(Number))];

const writeIds = (ids: number[]): string | null => (ids.length > 0 ? ids.join(',') : null);

const readCustomDays = (from: string | null, to: string | null): PeriodDays | null =>
  isApiDay(from) && isApiDay(to) && from <= to ? { periodStart: from, periodEnd: to } : null;

function readDays(period: FilterPeriod, params: URLSearchParams, today: string): PeriodDays | null {
  if (period === FilterPeriod.OVERALL) return null;
  if (period === FilterPeriod.CUSTOM) return readCustomDays(params.get('from'), params.get('to')) ?? periodAround(DEFAULT_PERIOD, today);
  return toShownDays(period, params.get('start'), today);
}

/** Reads the filters from the address and drops what is not valid, such as impossible days or payment methods that are gone. */
export function readCategoryFilters(params: URLSearchParams, today: string, paymentMethods?: PaymentMethod[]): CategoryFilters {
  const period = Object.values(FilterPeriod).find((option) => option === params.get('period')) ?? DEFAULT_PERIOD;
  const isKnown = (id: number) => !paymentMethods || paymentMethods.some((method) => method.id === id);

  return {
    view: Object.values(CategoryView).find((option) => option === params.get('type')) ?? DEFAULT_VIEW,
    period,
    days: readDays(period, params, today),
    paymentMethodIds: readIds(params.get('payment')).filter(isKnown),
    search: (params.get('search') ?? '').trim(),
    place: (params.get('place') ?? '').trim(),
    excludedIds: readIds(params.get('without')),
  };
}

const writePeriod = (period: FilterPeriod, days: PeriodDays | null, today: string): Record<string, string | null> => {
  const isPast = isCalendarPeriod(period) && days !== null && days.periodStart !== periodAround(period, today).periodStart;
  const customDays = period === FilterPeriod.CUSTOM ? days : null;
  return {
    period: period === DEFAULT_PERIOD ? null : period,
    start: isPast ? days.periodStart : null,
    from: customDays?.periodStart ?? null,
    to: customDays?.periodEnd ?? null,
  };
};

/** Writes changed filters as address parameters, null for those at their default; a period always comes with its days. */
export function toFilterParams(changes: Partial<CategoryFilters>, today: string): Record<string, string | null> {
  const { view, period, days = null, paymentMethodIds, search, place, excludedIds } = changes;
  return {
    ...(view && { type: view === DEFAULT_VIEW ? null : view }),
    ...(period && writePeriod(period, days, today)),
    ...(paymentMethodIds && { payment: writeIds(paymentMethodIds) }),
    ...(search !== undefined && { search: search || null }),
    ...(place !== undefined && { place: place || null }),
    ...(excludedIds && { without: writeIds(excludedIds) }),
  };
}

/** Starts a newly chosen period: the current week, month or year, or custom days that begin as the ones on screen. */
export function startPeriod(period: FilterPeriod, shownDays: PeriodDays | null, today: string): Pick<CategoryFilters, 'period' | 'days'> {
  if (period === FilterPeriod.OVERALL) return { period, days: null };
  if (period === FilterPeriod.CUSTOM) return { period, days: shownDays ?? periodAround(DEFAULT_PERIOD, today) };
  return { period, days: periodAround(period, today) };
}

/** The filters that the server applies; excluded categories are left out on the page. */
export const toStatisticsFilter = ({ days, paymentMethodIds, search, place }: CategoryFilters) => ({
  ...(days && toRecordRange(days)),
  paymentMethodIds: paymentMethodIds.length > 0 ? paymentMethodIds : undefined,
  search: search || undefined,
  place: place || undefined,
});

export const toggleId = (ids: number[], id: number): number[] =>
  ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];

/** Change that counts excluded categories again. */
export const includeCategories = (categories: CategoryStatItem[]) => ({ excludedIds }: CategoryFilters) => ({
  excludedIds: excludedIds.filter((id) => !categories.some(({ categoryId }) => categoryId === id)),
});

/** Names the chosen period, e.g. "December", "5–20 December" or "Overall". */
export function formatFilterPeriod({ period, days }: CategoryFilters, today: string, language: string, t: TFunction): string {
  if (!days) return t('DATE_RANGE_OVERALL');
  return isCalendarPeriod(period) ? formatPeriodName(period, days, today, language) : formatDayRange(days, today, language);
}

/** Link to a category's records on exactly the days of a period. */
export function categoryRecordsPath(categoryId: number, { periodStart, periodEnd }: PeriodDays): string {
  const params = new URLSearchParams({ period: FilterPeriod.CUSTOM, from: periodStart, to: periodEnd });
  return `/categories/${categoryId}?${params}`;
}

/** Link to the categories in which money was spent at a place during a period. */
export function placeCategoriesPath(place: string, period: BudgetPeriod, days: PeriodDays, today: string): string {
  const filters = Object.entries(toFilterParams({ period, days, place }, today));
  return `/categories?${new URLSearchParams(filters.flatMap(([name, value]) => (value === null ? [] : [[name, value]])))}`;
}
