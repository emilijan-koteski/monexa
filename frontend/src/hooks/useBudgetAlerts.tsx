import { useEffect, useRef } from 'react';
import { Stack } from '@mui/material';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { BudgetStatus } from '../enums/BudgetStatus';
import { useBudgets } from '../services/budgetService';
import { useCategories } from '../services/categoryService';
import type { Budget } from '../types/budgets';
import type { Category } from '../types/models';
import { formatExactAmount, getBudgetTitle } from '../utils/budgets';

const ALERT_LEVELS = [50, 20, 5, 0];
const ALERT_DURATION_MS = 6000;

const announcedLevels = new Set<string>();

const isComparable = (before: Budget, now: Budget): boolean =>
  before.current.periodStart === now.current.periodStart &&
  before.current.limit === now.current.limit &&
  before.allCategories === now.allCategories &&
  before.categoryIds.join() === now.categoryIds.join();

/** Tells whether a budget fell to a level it was not at before, and remembers that level so it is announced only once. */
function reachedNewLevel(before: Budget, now: Budget): boolean {
  if (!isComparable(before, now)) {
    return false;
  }
  const newLevels = ALERT_LEVELS
    .filter((level) => before.current.percentLeft > level && now.current.percentLeft <= level)
    .map((level) => `${now.id}/${now.current.periodStart}/${level}`)
    .filter((key) => !announcedLevels.has(key));
  newLevels.forEach((key) => announcedLevels.add(key));
  return newLevels.length > 0;
}

function alertText(budget: Budget, categories: Category[], t: TFunction): string {
  const name = getBudgetTitle(budget, categories, t);
  const { status, left, percentLeft } = budget.current;
  if (status === BudgetStatus.OVER) {
    return t('BUDGET_ALERT_OVER', { name, amount: formatExactAmount(-left, budget.currency) });
  }
  return percentLeft === 0 ? t('BUDGET_ALERT_USED_UP', { name }) : t('BUDGET_ALERT_LEFT', { name, percent: percentLeft });
}

/** Shows a toast when fresh data brings a budget down to 50, 20, 5 or 0 percent; mount it once, in the app layout. */
export function useBudgetAlerts(): void {
  const { t } = useTranslation();
  const { data: budgets } = useBudgets();
  const { data: categories } = useCategories();
  const lastSeen = useRef<Budget[]>([]);

  useEffect(() => {
    if (!budgets || !categories) {
      return;
    }
    const earlier = lastSeen.current;
    lastSeen.current = budgets;

    const fallen = budgets.filter((budget) => {
      const before = earlier.find(({ id }) => id === budget.id);
      return before !== undefined && reachedNewLevel(before, budget);
    });
    if (fallen.length > 0) {
      toast.warning(
        () => (
          <Stack gap={0.5}>
            {fallen.map((budget) => <span key={budget.id}>{alertText(budget, categories, t)}</span>)}
          </Stack>
        ),
        { autoClose: ALERT_DURATION_MS },
      );
    }
  }, [budgets, categories, t]);
}
