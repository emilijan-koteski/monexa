import './budget-dialog.scss';
import { Box, CircularProgress, DialogContent, DialogTitle, useMediaQuery, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { useCreateBudget, useUpdateBudget } from '../../services/budgetService';
import { useCategories } from '../../services/categoryService';
import { useSettings } from '../../services/settingService';
import type { Budget, UpdateBudgetRequest } from '../../types/budgets';
import { combineLoads } from '../../utils/queryLoads';
import AppDialog from '../app-dialog/AppDialog';
import HelpDialogTitle from '../help-hint/HelpDialogTitle';
import LoadError from '../load-error/LoadError';
import BudgetForm, { type BudgetFormData } from './BudgetForm';

interface BudgetDialogProps {
  open: boolean;
  onClose: () => void;
  budgets: Budget[];
  budget?: Budget;
}

const isSameScope = (budget: Budget, { scope }: BudgetFormData): boolean =>
  budget.allCategories === scope.allCategories &&
  budget.categoryIds.length === scope.categoryIds.length &&
  budget.categoryIds.every((id) => scope.categoryIds.includes(id));

/** Only what the user changed since the dialog opened, so that a new name does not undo a limit set on another device. */
const toUpdateRequest = (budget: Budget, data: BudgetFormData): UpdateBudgetRequest => ({
  name: data.name === (budget.name ?? '') ? undefined : data.name,
  amount: data.amount === budget.current.limit ? undefined : data.amount,
  ...(isSameScope(budget, data) ? undefined : data.scope),
});

function BudgetDialog({ open, onClose, budgets, budget }: BudgetDialogProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const categoriesQuery = useCategories();
  const settingsQuery = useSettings();
  const load = combineLoads(categoriesQuery, settingsQuery);
  const createMutation = useCreateBudget();
  const updateMutation = useUpdateBudget();
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleClose = () => {
    if (!isSaving) {
      onClose();
    }
  };

  const handleSubmit = async (data: BudgetFormData, openedBudget?: Budget) => {
    if (openedBudget) {
      await updateMutation.mutateAsync({ id: openedBudget.id, data: toUpdateRequest(openedBudget, data) });
      toast.success(t('BUDGET_UPDATED'));
    } else {
      const { scope, name, ...rest } = data;
      await createMutation.mutateAsync({ ...rest, ...scope, name: name || undefined });
      toast.success(t('BUDGET_CREATED'));
    }
    onClose();
  };

  return (
    <AppDialog open={open} onClose={handleClose} id="budget-dialog" maxWidth="sm" fullWidth fullScreen={isMobile}>
      {budget ? <HelpDialogTitle title={t('BUDGET_EDIT')} help={t('BUDGET_EDIT_HELP')} /> : <DialogTitle>{t('BUDGET_NEW')}</DialogTitle>}

      {categoriesQuery.data && settingsQuery.data ? (
        <BudgetForm
          budget={budget}
          budgets={budgets}
          categories={categoriesQuery.data}
          defaultCurrency={settingsQuery.data.currency}
          isSaving={isSaving}
          onSubmit={handleSubmit}
          onCancel={handleClose}
        />
      ) : (
        <DialogContent>
          {load.failed ? <LoadError onRetry={load.retry} /> : <Box className="loading-container"><CircularProgress /></Box>}
        </DialogContent>
      )}
    </AppDialog>
  );
}

export default BudgetDialog;
