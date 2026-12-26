import { useMemo } from 'react';
import { useMutation, useMutationState, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { ENV } from '../config/env';
import type { FinancialRecord } from '../types/models';
import type { RecordFilter, RecordRequest } from '../types/requests';
import type { RecordSuggestions, UsualRecord } from '../types/places';
import type { ApiResponse, RecordSummary } from '../types/responses';
import { apiClient, createAuthHeaders } from '../api/apiClient';
import { budgetQueryKeys } from './budgetService';
import { categoryStatisticsQueryKeys } from './categoryStatisticsService';
import { challengeQueryKeys } from './challengeService';
import { trendReportQueryKeys } from './trendReportService';

const API_BASE_URL = ENV.API_BASE_URL;
const SUGGESTION_STALE_TIME_MS = 30_000;

export const recordApi = {
  getAll: async (startDate?: string, endDate?: string): Promise<FinancialRecord[]> => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = await apiClient(`${API_BASE_URL}/records?${params.toString()}`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch records');
    }

    const result: ApiResponse<FinancialRecord[]> = await response.json();
    return Array.isArray(result.data) ? result.data : [];
  },

  getAllFiltered: async (filter: RecordFilter): Promise<FinancialRecord[]> => {
    const params = new URLSearchParams();
    if (filter.startDate) params.append('startDate', filter.startDate);
    if (filter.endDate) params.append('endDate', filter.endDate);
    if (filter.categoryId) params.append('categoryId', filter.categoryId.toString());
    if (filter.paymentMethodIds?.length) {
      filter.paymentMethodIds.forEach(id => params.append('paymentMethodIds', id.toString()));
    }
    if (filter.search) params.append('search', filter.search);
    if (filter.place) params.append('place', filter.place);
    if (filter.sortBy) params.append('sortBy', filter.sortBy);
    if (filter.sortOrder) params.append('sortOrder', filter.sortOrder);

    const response = await apiClient(`${API_BASE_URL}/records?${params.toString()}`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch records');
    }

    const result: ApiResponse<FinancialRecord[]> = await response.json();
    return Array.isArray(result.data) ? result.data : [];
  },

  getById: async (id: number): Promise<FinancialRecord> => {
    const response = await apiClient(`${API_BASE_URL}/records/${id}`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch record');
    }

    const result: ApiResponse<FinancialRecord> = await response.json();
    return result.data;
  },

  create: async (data: RecordRequest): Promise<FinancialRecord> => {
    const response = await apiClient(`${API_BASE_URL}/records`, {
      method: 'POST',
      headers: createAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create record');
    }

    const result: ApiResponse<FinancialRecord> = await response.json();
    return result.data;
  },

  update: async (id: number, data: Partial<RecordRequest>): Promise<FinancialRecord> => {
    const response = await apiClient(`${API_BASE_URL}/records/${id}`, {
      method: 'PATCH',
      headers: createAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update record');
    }

    const result: ApiResponse<FinancialRecord> = await response.json();
    return result.data;
  },

  delete: async (id: number): Promise<void> => {
    const response = await apiClient(`${API_BASE_URL}/records/${id}`, {
      method: 'DELETE',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to delete record');
    }
  },

  getSuggestions: async (categoryId: number): Promise<RecordSuggestions> => {
    const response = await apiClient(`${API_BASE_URL}/records/suggestions?categoryId=${categoryId}`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch suggestions');
    }

    const result: ApiResponse<RecordSuggestions> = await response.json();
    return result.data;
  },

  getUsual: async (): Promise<UsualRecord[]> => {
    const response = await apiClient(`${API_BASE_URL}/records/usual`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch usual records');
    }

    const result: ApiResponse<UsualRecord[]> = await response.json();
    return Array.isArray(result.data) ? result.data : [];
  },

  getSummary: async (startDate?: string, endDate?: string): Promise<RecordSummary> => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = await apiClient(`${API_BASE_URL}/records/summary?${params.toString()}`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch summary');
    }

    const result: ApiResponse<RecordSummary> = await response.json();
    return result.data;
  },
};

export const recordQueryKeys = {
  all: ['records'] as const,
  lists: () => [...recordQueryKeys.all, 'list'] as const,
  list: (startDate?: string, endDate?: string) =>
    [...recordQueryKeys.lists(), { startDate, endDate }] as const,
  filteredLists: () => [...recordQueryKeys.all, 'filtered'] as const,
  filtered: (filter: RecordFilter) => [...recordQueryKeys.filteredLists(), filter] as const,
  details: () => [...recordQueryKeys.all, 'detail'] as const,
  detail: (id: number) => [...recordQueryKeys.details(), id] as const,
  suggestions: (categoryId: number) => [...recordQueryKeys.all, 'suggestions', categoryId] as const,
  usual: () => [...recordQueryKeys.all, 'usual'] as const,
  summaries: () => [...recordQueryKeys.all, 'summary'] as const,
  summary: (startDate?: string, endDate?: string) =>
    [...recordQueryKeys.summaries(), { startDate, endDate }] as const,
  wantMarks: () => [...recordQueryKeys.all, 'want-marks'] as const,
};

export const useRecords = (startDate?: string, endDate?: string) => {
  return useQuery({
    queryKey: recordQueryKeys.list(startDate, endDate),
    queryFn: () => recordApi.getAll(startDate, endDate),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: true,
  });
};

export const useRecord = (id: number) => {
  return useQuery({
    queryKey: recordQueryKeys.detail(id),
    queryFn: () => recordApi.getById(id),
    enabled: !!id,
  });
};

export const useRecordSummary = (startDate?: string, endDate?: string) => {
  return useQuery({
    queryKey: recordQueryKeys.summary(startDate, endDate),
    queryFn: () => recordApi.getSummary(startDate, endDate),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: true,
  });
};

export const useFilteredRecords = (filter: RecordFilter) => {
  return useQuery({
    queryKey: recordQueryKeys.filtered(filter),
    queryFn: () => recordApi.getAllFiltered(filter),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: true,
    enabled: !!filter.categoryId,
  });
};

export const useRecordSuggestions = (categoryId: number) => {
  return useQuery({
    queryKey: recordQueryKeys.suggestions(categoryId),
    queryFn: () => recordApi.getSuggestions(categoryId),
    enabled: categoryId > 0,
    staleTime: SUGGESTION_STALE_TIME_MS,
  });
};

export const useUsualRecords = () => {
  return useQuery({
    queryKey: recordQueryKeys.usual(),
    queryFn: recordApi.getUsual,
    staleTime: SUGGESTION_STALE_TIME_MS,
  });
};

/** Reloads everything that is computed from the records. */
const refreshSpending = (queryClient: QueryClient) =>
  [recordQueryKeys, categoryStatisticsQueryKeys, trendReportQueryKeys, budgetQueryKeys, challengeQueryKeys]
    .forEach((keys) => queryClient.invalidateQueries({ queryKey: keys.all }));

export const useCreateRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: recordApi.create,
    onSuccess: () => refreshSpending(queryClient),
  });
};

export const useUpdateRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: RecordRequest }) =>
      recordApi.update(id, data),
    onSuccess: () => refreshSpending(queryClient),
  });
};

export const useDeleteRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: recordApi.delete,
    onSuccess: () => refreshSpending(queryClient),
  });
};

interface WantMark {
  recordId: number;
  isWant: boolean;
}

const pendingWantMarks = { mutationKey: recordQueryKeys.wantMarks(), status: 'pending' } as const;

/** Marks that are still being saved, by record. They go before the loaded ones, so that a refetch in between cannot undo a tap on screen. */
export const usePendingWants = (): ReadonlyMap<number, boolean> => {
  const marks = useMutationState({ filters: pendingWantMarks, select: ({ state }) => state.variables as WantMark });

  return useMemo(() => new Map(marks.map(({ recordId, isWant }) => [recordId, isWant])), [marks]);
};

/** Marks a record as a want or takes the mark away, one save after the other for each record. Offline it fails at once instead of waiting unnoticed. */
export const useToggleWant = ({ recordId, isWant: shownIsWant }: WantMark, onError: () => void) => {
  const queryClient = useQueryClient();
  const changedKeys = [recordQueryKeys.all, categoryStatisticsQueryKeys.all];

  const { mutate } = useMutation({
    mutationKey: recordQueryKeys.wantMarks(),
    scope: { id: `want-mark-${recordId}` },
    networkMode: 'always',
    mutationFn: ({ isWant }: WantMark) => recordApi.update(recordId, { isWant }),
    onSuccess: (_, { isWant }) =>
      queryClient.setQueriesData<FinancialRecord[]>({ queryKey: recordQueryKeys.filteredLists() }, (records) =>
        records?.map((record) => (record.id === recordId ? { ...record, isWant } : record))),
    onError,
    onSettled: async () => {
      const isLastPending = queryClient.isMutating(pendingWantMarks) === 1;
      await Promise.all(changedKeys.map((queryKey) => queryClient.cancelQueries({ queryKey })));
      if (isLastPending) {
        changedKeys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      }
    },
  });

  return () => {
    const pending = queryClient.getMutationCache().findAll(pendingWantMarks).map(({ state }) => state.variables as WantMark);
    const latest = pending.filter((mark) => mark.recordId === recordId).at(-1);
    mutate({ recordId, isWant: !(latest?.isWant ?? shownIsWant) });
  };
};
