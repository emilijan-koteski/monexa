import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useBudgets } from '../services/budgetService';
import { categoryQueryKeys, useCategories } from '../services/categoryService';
import { useChallenges } from '../services/challengeService';

/** Reloads the categories when a budget or a challenge has one that is not loaded yet, such as one made on another device; mount it once, in the app layout. */
export function useMissingCategoryRefresh(): void {
  const queryClient = useQueryClient();
  const { data: budgets } = useBudgets();
  const { data: challenges } = useChallenges();
  const { data: categories } = useCategories();

  useEffect(() => {
    if (!categories) {
      return;
    }
    const known = new Set(categories.map(({ id }) => id));
    const used = [
      ...(budgets ?? []).flatMap(({ categoryIds }) => categoryIds),
      ...(challenges ?? []).map(({ categoryId }) => categoryId),
    ];
    if (used.some((id) => !known.has(id))) {
      queryClient.invalidateQueries({ queryKey: categoryQueryKeys.lists() });
    }
  }, [budgets, challenges, categories, queryClient]);
}
