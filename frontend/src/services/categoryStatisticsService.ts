import { useIsFetching, useQuery } from '@tanstack/react-query';
import { ENV } from '../config/env';
import type { BudgetPeriod } from '../enums/BudgetPeriod';
import type { PeriodComparison } from '../types/periods';
import type { ApiResponse, CategoryStatistics } from '../types/responses';
import { apiClient, createAuthHeaders } from '../api/apiClient';
import { liveQuery } from '../api/liveQuery';
import { periodAround, shiftPeriod, toRecordRange } from '../utils/periods';

const API_BASE_URL = ENV.API_BASE_URL;

export interface CategoryStatisticsFilter {
  startDate?: string;
  endDate?: string;
  paymentMethodIds?: number[];
  search?: string;
}

export const categoryStatisticsApi = {
  getStatistics: async (filter: CategoryStatisticsFilter): Promise<CategoryStatistics> => {
    const params = new URLSearchParams();
    if (filter.startDate) params.append('startDate', filter.startDate);
    if (filter.endDate) params.append('endDate', filter.endDate);
    if (filter.paymentMethodIds?.length) {
      filter.paymentMethodIds.forEach(id => params.append('paymentMethodIds', id.toString()));
    }
    if (filter.search) params.append('search', filter.search);

    const response = await apiClient(`${API_BASE_URL}/categories/statistics?${params.toString()}`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch category statistics');
    }

    const result: ApiResponse<CategoryStatistics> = await response.json();
    return result.data;
  },
};

export const categoryStatisticsQueryKeys = {
  all: ['categoryStatistics'] as const,
  statistics: (filter: CategoryStatisticsFilter) =>
    [...categoryStatisticsQueryKeys.all, filter] as const,
  comparison: (period: BudgetPeriod, periodStart: string) =>
    [...categoryStatisticsQueryKeys.all, 'comparison', period, periodStart] as const,
};

/** Loads statistics and keeps showing the last ones until those for newly chosen filters have arrived. */
export const useCategoryStatistics = (filter: CategoryStatisticsFilter, enabled = true) =>
  useQuery({
    queryKey: categoryStatisticsQueryKeys.statistics(filter),
    queryFn: () => categoryStatisticsApi.getStatistics(filter),
    enabled,
    placeholderData: (previous) => previous,
    ...liveQuery,
  });

/** Tells whether statistics on screen are known to be outdated and are loading again. */
export const useIsReloadingStatistics = (): boolean =>
  useIsFetching({ queryKey: categoryStatisticsQueryKeys.all, predicate: ({ state }) => state.isInvalidated }) > 0;

const comparePeriods = async (period: BudgetPeriod, periodStart: string): Promise<PeriodComparison> => {
  const days = periodAround(period, periodStart);
  const previousDays = shiftPeriod(period, periodStart, -1);
  const [statistics, previousStatistics] = await Promise.all([
    categoryStatisticsApi.getStatistics(toRecordRange(days)),
    categoryStatisticsApi.getStatistics(toRecordRange(previousDays)),
  ]);
  return { period, days, statistics, previousDays, previousStatistics };
};

/** Loads a period together with the one before it, and keeps showing the last result until a newly chosen period has arrived. */
export const usePeriodComparison = (period: BudgetPeriod, periodStart: string, enabled = true) =>
  useQuery({
    queryKey: categoryStatisticsQueryKeys.comparison(period, periodStart),
    queryFn: () => comparePeriods(period, periodStart),
    enabled,
    placeholderData: (previous) => previous,
    ...liveQuery,
  });
