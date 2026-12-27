import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ENV } from '../config/env';
import type { Category } from '../types/models';
import type { ApiResponse } from '../types/responses';
import type { CategoryRequest } from '../types/requests';
import { apiClient, createAuthHeaders } from '../api/apiClient';
import { toRequestError } from '../api/requestError';
import { budgetQueryKeys } from './budgetService';
import { challengeQueryKeys } from './challengeService';
import { trendReportQueryKeys } from './trendReportService';

export const categoryApi = {
  getAll: async (): Promise<Category[]> => {
    const response = await apiClient(`${ENV.API_BASE_URL}/categories`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch categories');
    }

    const result: ApiResponse<Category[]> = await response.json();
    return result.data;
  },

  getById: async (id: number): Promise<Category> => {
    const response = await apiClient(`${ENV.API_BASE_URL}/categories/${id}`, {
      method: 'GET',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch category');
    }

    const result: ApiResponse<Category> = await response.json();
    return result.data;
  },

  create: async (data: CategoryRequest): Promise<Category> => {
    const response = await apiClient(`${ENV.API_BASE_URL}/categories`, {
      method: 'POST',
      headers: createAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create category');
    }

    const result: ApiResponse<Category> = await response.json();
    return result.data;
  },

  update: async (id: number, data: Partial<CategoryRequest>): Promise<Category> => {
    const response = await apiClient(`${ENV.API_BASE_URL}/categories/${id}`, {
      method: 'PATCH',
      headers: createAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw await toRequestError(response, 'Failed to update category');
    }

    const result: ApiResponse<Category> = await response.json();
    return result.data;
  },

  saveOrder: async (ids: number[]): Promise<Category[]> => {
    const response = await apiClient(`${ENV.API_BASE_URL}/categories/order`, {
      method: 'PUT',
      headers: createAuthHeaders(),
      body: JSON.stringify({ ids }),
    });

    if (!response.ok) {
      throw await toRequestError(response, 'Failed to save the order of categories');
    }

    const result: ApiResponse<Category[]> = await response.json();
    return result.data;
  },

  delete: async (id: number): Promise<void> => {
    const response = await apiClient(`${ENV.API_BASE_URL}/categories/${id}`, {
      method: 'DELETE',
      headers: createAuthHeaders(),
    });

    if (!response.ok) {
      throw await toRequestError(response, 'Failed to delete category');
    }
  },
};

export const categoryQueryKeys = {
  all: ['categories'] as const,
  lists: () => [...categoryQueryKeys.all, 'list'] as const,
  details: () => [...categoryQueryKeys.all, 'detail'] as const,
  detail: (id: number) => [...categoryQueryKeys.details(), id] as const,
};

export const useCategories = () => {
  return useQuery({
    queryKey: categoryQueryKeys.lists(),
    queryFn: categoryApi.getAll,
    staleTime: 5 * 60 * 1000,
  });
};

export const useCategory = (id: number) => {
  return useQuery({
    queryKey: categoryQueryKeys.detail(id),
    queryFn: () => categoryApi.getById(id),
    enabled: !!id && id > 0,
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: categoryApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: trendReportQueryKeys.all });
    },
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CategoryRequest> }) =>
      categoryApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: trendReportQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: budgetQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: challengeQueryKeys.all });
    },
  });
};

export const useSaveCategoryOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: categoryApi.saveOrder,
    onSuccess: (categories) => {
      queryClient.setQueryData(categoryQueryKeys.lists(), categories);
      queryClient.invalidateQueries({ queryKey: trendReportQueryKeys.all });
    },
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: categoryApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: trendReportQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: budgetQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: challengeQueryKeys.all });
    },
  });
};
