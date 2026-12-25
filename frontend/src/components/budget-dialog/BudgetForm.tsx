import { useState } from 'react';
import { Box, Button, CircularProgress, DialogActions, DialogContent, MenuItem, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { isConflictError } from '../../api/requestError';
import { BudgetPeriod } from '../../enums/BudgetPeriod';
import { CategoryType } from '../../enums/CategoryType';
import { Currency } from '../../enums/Currency';
import type { Budget, BudgetScope } from '../../types/budgets';
import type { Category } from '../../types/models';
import { formatAmount, stripCommas } from '../../utils/amount';
import { getBudgetCategories } from '../../utils/budgets';
import AmountField from '../amount-field/AmountField';
import CategoryPicker from '../category-picker/CategoryPicker';
import BudgetSuggestionLine from './BudgetSuggestionLine';

const ALL_EXPENSES_ID = -1;
const MIN_AMOUNT = 0.01;
const AMOUNT_LIMIT = 1e12;
const MAX_NAME_LENGTH = 60;

const toNumber = (amount: string): number => Number(stripCommas(amount));

const budgetSchema = z.object({
  scope: z
    .object({ allCategories: z.boolean(), categoryIds: z.array(z.number()) })
    .refine((scope) => scope.allCategories || scope.categoryIds.length > 0, 'BUDGET_FOR_REQUIRED'),
  name: z.string().trim().max(MAX_NAME_LENGTH, 'BUDGET_NAME_TOO_LONG'),
  period: z.enum(BudgetPeriod),
  amount: z
    .string()
    .refine((amount) => toNumber(amount) >= MIN_AMOUNT, 'AMOUNT_MIN')
    .refine((amount) => toNumber(amount) < AMOUNT_LIMIT, 'BUDGET_AMOUNT_TOO_LARGE'),
  currency: z.string(),
});

type BudgetFormInput = z.infer<typeof budgetSchema>;

export interface BudgetFormData extends Omit<BudgetFormInput, 'amount'> {
  amount: number;
}

interface BudgetFormProps {
  budget?: Budget;
  budgets: Budget[];
  categories: Category[];
  defaultCurrency: string;
  isSaving: boolean;
  onSubmit: (data: BudgetFormData, openedBudget?: Budget) => Promise<void>;
  onCancel: () => void;
}

/** A new budget covers all expenses, unless such a budget already exists for the period. */
const defaultScope = (budgets: Budget[], period: BudgetPeriod): BudgetScope => ({
  allCategories: !budgets.some((budget) => budget.allCategories && budget.period === period),
  categoryIds: [],
});

function BudgetForm({ budget, budgets, categories, defaultCurrency, isSaving, onSubmit, onCancel }: BudgetFormProps) {
  const { t } = useTranslation();
  const [openedBudget] = useState(budget);
  const [isScopeChosen, setIsScopeChosen] = useState(!!budget);

  const { control, handleSubmit, setValue, setError, clearErrors, formState: { errors, isSubmitted } } = useForm<BudgetFormInput>({
    resolver: zodResolver(budgetSchema),
    defaultValues: budget
      ? {
        scope: { allCategories: budget.allCategories, categoryIds: budget.categoryIds },
        name: budget.name ?? '',
        period: budget.period,
        amount: formatAmount(budget.current.limit.toString()),
        currency: budget.currency,
      }
      : {
        scope: defaultScope(budgets, BudgetPeriod.MONTHLY),
        name: '',
        period: BudgetPeriod.MONTHLY,
        amount: '',
        currency: defaultCurrency,
      },
  });
  const [scope, name, period, currency] = useWatch({ control, name: ['scope', 'name', 'period', 'currency'] });

  const allExpenses: Category = { id: ALL_EXPENSES_ID, userId: 0, name: t('BUDGET_ALL_EXPENSES'), type: CategoryType.EXPENSE };
  const showName = scope.categoryIds.length > 1 || !!name || !!budget?.name;

  const chooseScope = (chosen: BudgetScope) => {
    setIsScopeChosen(true);
    setValue('scope', chosen, { shouldValidate: isSubmitted });
  };

  const changePeriod = (changed: BudgetPeriod | null) => {
    if (!changed) return;
    setValue('period', changed);
    clearErrors('scope');
    if (!isScopeChosen) {
      setValue('scope', defaultScope(budgets, changed));
    }
  };

  const submit = async (data: BudgetFormInput) => {
    try {
      await onSubmit({ ...data, amount: toNumber(data.amount) }, openedBudget);
    } catch (error) {
      if (isConflictError(error)) {
        setError('scope', { message: 'BUDGET_EXISTS' });
      } else {
        toast.error(t('BUDGET_SAVE_ERROR'));
      }
    }
  };

  return (
    <>
      <DialogContent>
        <form id="budget-form" onSubmit={handleSubmit(submit)}>
          <CategoryPicker
            label={t('BUDGET_FOR')}
            categories={categories.filter((category) => category.type === CategoryType.EXPENSE)}
            value={scope.allCategories ? [allExpenses] : getBudgetCategories(scope, categories)}
            onChange={(chosen) => chooseScope({ allCategories: false, categoryIds: chosen.map((category) => category.id) })}
            allOption={allExpenses}
            allChecked={scope.allCategories}
            onAllToggle={() => chooseScope({ allCategories: !scope.allCategories, categoryIds: [] })}
            errorText={errors.scope?.message && t(errors.scope.message)}
          />

          {showName && (
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label={t('BUDGET_NAME')}
                  fullWidth
                  autoComplete="off"
                  error={!!errors.name}
                  helperText={errors.name?.message && t(errors.name.message)}
                />
              )}
            />
          )}

          <Box className="period-field">
            <Typography variant="body2" id="budget-period-label" color="text.secondary">{t('BUDGET_PERIOD')}</Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              value={period}
              onChange={(_, changed: BudgetPeriod | null) => changePeriod(changed)}
              disabled={!!budget}
              className="period-toggle"
              aria-labelledby="budget-period-label"
            >
              {Object.values(BudgetPeriod).map((option) => (
                <ToggleButton key={option} value={option}>{t(`BUDGET_PERIOD_${option}`)}</ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>

          <Box className="amount-group">
            <Box className="amount-currency-row">
              <Controller
                name="amount"
                control={control}
                render={({ field }) => (
                  <AmountField
                    {...field}
                    label={t('BUDGET_AMOUNT')}
                    error={!!errors.amount}
                    helperText={errors.amount?.message && t(errors.amount.message)}
                    className="amount-field"
                  />
                )}
              />
              <Controller
                name="currency"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label={t('CURRENCY')} disabled={!!budget} className="currency-field">
                    {Object.values(Currency).map((option) => (
                      <MenuItem key={option} value={option}>{option}</MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Box>
            <BudgetSuggestionLine
              scope={scope}
              period={period}
              currency={currency}
              onUse={(amount) => setValue('amount', formatAmount(amount.toString()), { shouldValidate: isSubmitted })}
            />
          </Box>
        </form>
      </DialogContent>

      <DialogActions className="dialog-actions">
        <Button onClick={onCancel} disabled={isSaving} className="cancel-button">{t('CANCEL')}</Button>
        <Button type="submit" form="budget-form" variant="contained" disabled={isSaving} className="submit-button">
          {isSaving ? <CircularProgress size={24} /> : t(budget ? 'UPDATE' : 'CREATE')}
        </Button>
      </DialogActions>
    </>
  );
}

export default BudgetForm;
