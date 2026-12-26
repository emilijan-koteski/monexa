import { useCallback, useMemo } from 'react';
import { usePaymentMethods } from '../services/paymentMethodService';
import type { CategoryFilters } from '../types/categories';
import { readCategoryFilters, toFilterParams } from '../utils/categoryFilters';
import { useMergedSearchParams } from './useMergedSearchParams';
import { useToday } from './useToday';

export type ChangeFilters = (change: (current: CategoryFilters) => Partial<CategoryFilters>) => void;

/** Filters of the Categories pages, kept in the address. They are ready once the chosen payment methods are known to exist. */
export function useCategoryFilters() {
  const today = useToday();
  const [searchParams, mergeSearchParams] = useMergedSearchParams();
  const paymentMethodsQuery = usePaymentMethods();
  const { data: paymentMethods } = paymentMethodsQuery;

  const filters = useMemo(() => readCategoryFilters(searchParams, today, paymentMethods), [searchParams, today, paymentMethods]);

  const changeFilters: ChangeFilters = useCallback((change) => {
    const current = readCategoryFilters(new URLSearchParams(window.location.search), today, paymentMethods);
    mergeSearchParams(toFilterParams(change(current), today));
  }, [mergeSearchParams, today, paymentMethods]);

  const isReady = paymentMethods !== undefined || filters.paymentMethodIds.length === 0;

  return { filters, changeFilters, paymentMethodsQuery, isReady };
}
