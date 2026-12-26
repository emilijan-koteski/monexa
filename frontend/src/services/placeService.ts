import { useQuery } from '@tanstack/react-query';
import { ENV } from '../config/env';
import { apiClient, createAuthHeaders } from '../api/apiClient';
import { liveQuery } from '../api/liveQuery';
import type { PlaceStatistics } from '../types/places';
import type { RecordFilter } from '../types/requests';
import type { ApiResponse } from '../types/responses';
import type { PeriodSource } from './periodComparison';
import { recordQueryKeys } from './recordService';

const API_BASE_URL = ENV.API_BASE_URL;
const PLACES_STALE_TIME_MS = 5 * 60 * 1000;

export type PlaceStatisticsFilter = Omit<RecordFilter, 'sortBy' | 'sortOrder'>;

export const placeApi = {
  getAll: async (): Promise<string[]> => {
    const response = await apiClient(`${API_BASE_URL}/places`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch places');
    }

    const result: ApiResponse<string[]> = await response.json();
    return Array.isArray(result.data) ? result.data : [];
  },

  getStatistics: async (filter: PlaceStatisticsFilter): Promise<PlaceStatistics> => {
    const params = new URLSearchParams();
    if (filter.startDate) params.append('startDate', filter.startDate);
    if (filter.endDate) params.append('endDate', filter.endDate);
    if (filter.categoryId) params.append('categoryId', filter.categoryId.toString());
    filter.paymentMethodIds?.forEach((id) => params.append('paymentMethodIds', id.toString()));
    if (filter.search) params.append('search', filter.search);
    if (filter.place) params.append('place', filter.place);

    const response = await apiClient(`${API_BASE_URL}/places/statistics?${params.toString()}`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch place statistics');
    }

    const result: ApiResponse<PlaceStatistics> = await response.json();
    return result.data;
  },
};

export const placeQueryKeys = {
  all: [...recordQueryKeys.all, 'places'] as const,
  list: () => [...placeQueryKeys.all, 'list'] as const,
  statistics: (filter: PlaceStatisticsFilter) => [...placeQueryKeys.all, 'statistics', filter] as const,
  comparison: () => [...placeQueryKeys.all, 'comparison'] as const,
};

export const usePlaces = () =>
  useQuery({
    queryKey: placeQueryKeys.list(),
    queryFn: placeApi.getAll,
    staleTime: PLACES_STALE_TIME_MS,
  });

export const usePlaceStatistics = (filter: PlaceStatisticsFilter, enabled: boolean) =>
  useQuery({
    queryKey: placeQueryKeys.statistics(filter),
    queryFn: () => placeApi.getStatistics(filter),
    enabled,
    ...liveQuery,
  });

export const placeSource: PeriodSource<PlaceStatistics> = {
  queryKey: placeQueryKeys.comparison(),
  load: placeApi.getStatistics,
};
