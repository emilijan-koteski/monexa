import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useBudgets } from '../services/budgetService';
import { categoryQueryKeys, useCategories } from '../services/categoryService';

/** Reloads the categories when a budget has one that is not loaded yet, such as one made on another device; mount it once, in the app layout. */
export function useBudgetCategoryRefresh(): void {
  const queryClient = useQueryClient();
  const { data: budgets } = useBudgets();
  const { data: categories } = useCategories();

  useEffect(() => {
    if (!budgets || !categories) {
      return;
    }
    const known = new Set(categories.map(({ id }) => id));
    if (budgets.some(({ categoryIds }) => categoryIds.some((id) => !known.has(id)))) {
      queryClient.invalidateQueries({ queryKey: categoryQueryKeys.lists() });
    }
  }, [budgets, categories, queryClient]);
}
