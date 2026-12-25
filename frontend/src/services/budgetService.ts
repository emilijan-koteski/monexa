import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { liveQuery } from '../api/liveQuery';
import { createResourceRequest } from '../api/resourceRequest';
import { BudgetPeriod } from '../enums/BudgetPeriod';
import { useToday } from '../hooks/useToday';
import type { Budget, BudgetDetails, BudgetScope, BudgetSuggestion, CreateBudgetRequest, UpdateBudgetRequest } from '../types/budgets';

interface SuggestionFilter extends BudgetScope {
  period: BudgetPeriod;
  currency: string;
}

const budgetRequest = createResourceRequest('/budgets');

export const budgetApi = {
  getAll: (today: string) => budgetRequest<Budget[]>(`?${new URLSearchParams({ today })}`),

  getById: (id: number, today: string, periodStart?: string) => {
    const params = new URLSearchParams({ today });
    if (periodStart) params.set('periodStart', periodStart);
    return budgetRequest<BudgetDetails>(`/${id}?${params}`);
  },

  getSuggestion: ({ period, currency, allCategories, categoryIds }: SuggestionFilter, today: string) => {
    const params = new URLSearchParams({ period, currency, today });
    if (allCategories) {
      params.set('allCategories', 'true');
    } else {
      categoryIds.forEach((id) => params.append('categoryIds', id.toString()));
    }
    return budgetRequest<BudgetSuggestion>(`/suggestion?${params}`);
  },

  create: (data: CreateBudgetRequest, today: string) => budgetRequest<Budget>('', 'POST', { ...data, today }),
  update: (id: number, data: UpdateBudgetRequest, today: string) => budgetRequest<Budget>(`/${id}`, 'PATCH', { ...data, today }),
  delete: (id: number) => budgetRequest<void>(`/${id}`, 'DELETE'),
};

export const budgetQueryKeys = {
  all: ['budgets'] as const,
  lists: () => [...budgetQueryKeys.all, 'list'] as const,
  list: (today: string) => [...budgetQueryKeys.lists(), today] as const,
  detail: (id: number, today: string, periodStart?: string) =>
    [...budgetQueryKeys.all, 'detail', id, { today, periodStart }] as const,
  suggestion: (filter: SuggestionFilter, today: string) => [...budgetQueryKeys.all, 'suggestion', filter, today] as const,
};

export const useBudgets = () => {
  const today = useToday();

  return useQuery({
    queryKey: budgetQueryKeys.list(today),
    queryFn: () => budgetApi.getAll(today),
    placeholderData: (previous) => previous,
    ...liveQuery,
  });
};

export const useBudget = (id: number, periodStart?: string) => {
  const today = useToday();

  return useQuery({
    queryKey: budgetQueryKeys.detail(id, today, periodStart),
    queryFn: () => budgetApi.getById(id, today, periodStart),
    enabled: id > 0,
    placeholderData: (previous) => (previous?.id === id ? previous : undefined),
    ...liveQuery,
  });
};

export const useBudgetSuggestion = (filter: SuggestionFilter) => {
  const today = useToday();

  return useQuery({
    queryKey: budgetQueryKeys.suggestion(filter, today),
    queryFn: () => budgetApi.getSuggestion(filter, today),
    enabled: filter.allCategories || filter.categoryIds.length > 0,
    ...liveQuery,
  });
};

export const useCreateBudget = () => {
  const queryClient = useQueryClient();
  const today = useToday();

  return useMutation({
    mutationFn: (data: CreateBudgetRequest) => budgetApi.create(data, today),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: budgetQueryKeys.all });
    },
  });
};

export const useUpdateBudget = () => {
  const queryClient = useQueryClient();
  const today = useToday();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateBudgetRequest }) => budgetApi.update(id, data, today),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: budgetQueryKeys.all });
    },
  });
};

export const useDeleteBudget = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: budgetApi.delete,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: budgetQueryKeys.lists() });
    },
  });
};
