import './recurring-expense-dialog.scss';
import { useEffect, useState } from 'react';
import { DialogTitle, DialogContent, DialogActions, Button, TextField, MenuItem, Box, CircularProgress, useMediaQuery, useTheme } from '@mui/material';
import AmountField from '../amount-field/AmountField';
import AppDialog from '../app-dialog/AppDialog';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { startOfDay } from 'date-fns';
import type { RecurringExpense } from '../../types/models';
import { useCategories } from '../../services/categoryService';
import { usePaymentMethods } from '../../services/paymentMethodService';
import { useSettings } from '../../services/settingService';
import { combineLoads } from '../../utils/queryLoads';
import LoadError from '../load-error/LoadError';
import CategoryField from '../category-field/CategoryField';
import PaymentMethodField from '../payment-method-field/PaymentMethodField';
import PlaceField from '../place-field/PlaceField';
import QuickCreateDialogs, { type QuickCreate } from '../quick-create-dialogs/QuickCreateDialogs';
import WantSwitch from '../want-switch/WantSwitch';
import { useSingleRun } from '../../hooks/useSingleRun';
import { formatAmount, stripCommas } from '../../utils/amount';
import { fromApiDateTime } from '../../utils/date';
import { canBeWant } from '../../utils/wants';
import { Currency } from '../../enums/Currency';
import { RecurrenceFrequency } from '../../enums/RecurrenceFrequency';

interface RecurringExpenseDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: RecurringExpenseFormData) => void | Promise<void>;
  recurringExpense?: RecurringExpense | null;
  isLoading?: boolean;
}

export interface RecurringExpenseFormData {
  categoryId: number;
  paymentMethodId: number;
  amount: number;
  currency: string;
  frequency: RecurrenceFrequency;
  startDate: Date;
  endDate?: Date | null;
  description: string;
  place: string;
  isWant: boolean;
}

interface RecurringExpenseFormInput {
  categoryId: number;
  paymentMethodId: number;
  amount: string;
  currency: string;
  frequency: RecurrenceFrequency;
  startDate: Date;
  endDate?: Date | null;
  description: string;
  place: string;
  isWant: boolean;
}

const recurringExpenseSchema = z
  .object({
    categoryId: z.number().min(1, 'CATEGORY_REQUIRED'),
    paymentMethodId: z.number().min(1, 'PAYMENT_METHOD_REQUIRED'),
    amount: z.string().refine(
      (val) => {
        const num = Number(val.replace(/,/g, ''));
        return !isNaN(num) && num >= 0.01;
      },
      { message: 'AMOUNT_MIN' },
    ),
    currency: z.string().min(1, 'CURRENCY_REQUIRED'),
    frequency: z.enum(
      [RecurrenceFrequency.DAILY, RecurrenceFrequency.WEEKLY, RecurrenceFrequency.MONTHLY, RecurrenceFrequency.YEARLY],
      { message: 'FREQUENCY_REQUIRED' },
    ),
    startDate: z.date(),
    endDate: z.date().nullable().optional(),
    description: z.string(),
    place: z.string(),
    isWant: z.boolean(),
  })
  .refine((data) => !data.endDate || data.endDate >= data.startDate, {
    message: 'END_DATE_BEFORE_START',
    path: ['endDate'],
  });

function RecurringExpenseDialog({ open, onClose, onSubmit, recurringExpense, isLoading = false }: RecurringExpenseDialogProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const categoriesQuery = useCategories();
  const paymentMethodsQuery = usePaymentMethods();
  const settingsQuery = useSettings();
  const load = combineLoads(categoriesQuery, paymentMethodsQuery, settingsQuery);
  const { data: categories, isLoading: categoriesLoading } = categoriesQuery;
  const { data: paymentMethods, isLoading: paymentMethodsLoading } = paymentMethodsQuery;
  const { data: settings } = settingsQuery;

  const today = startOfDay(new Date());

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty, isSubmitted },
  } = useForm<RecurringExpenseFormInput>({
    resolver: zodResolver(recurringExpenseSchema),
    defaultValues: {
      categoryId: 0,
      paymentMethodId: 0,
      amount: '',
      currency: settings?.currency || Currency.MKD,
      frequency: RecurrenceFrequency.MONTHLY,
      startDate: today,
      endDate: null,
      description: '',
      place: '',
      isWant: false,
    },
  });

  useEffect(() => {
    if (open) {
      if (recurringExpense) {
        reset({
          categoryId: recurringExpense.categoryId,
          paymentMethodId: recurringExpense.paymentMethodId,
          amount: formatAmount(String(recurringExpense.amount)),
          currency: recurringExpense.currency,
          frequency: recurringExpense.frequency,
          startDate: fromApiDateTime(recurringExpense.startDate),
          endDate: recurringExpense.endDate ? fromApiDateTime(recurringExpense.endDate) : null,
          description: recurringExpense.description || '',
          place: recurringExpense.place || '',
          isWant: recurringExpense.isWant ?? false,
        });
      } else {
        reset({
          categoryId: 0,
          paymentMethodId: 0,
          amount: '',
          currency: settings?.currency || Currency.MKD,
          frequency: RecurrenceFrequency.MONTHLY,
          startDate: startOfDay(new Date()),
          endDate: null,
          description: '',
          place: '',
          isWant: false,
        });
      }
    }
  }, [open, recurringExpense, settings, reset]);

  const submitOnce = useSingleRun(onSubmit);

  const handleFormSubmit = (data: RecurringExpenseFormInput) =>
    submitOnce({
      ...data,
      amount: Number(stripCommas(data.amount)),
      isWant: data.isWant && canBeWant(categories, data.categoryId),
    });

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  const [quickCreate, setQuickCreate] = useState<QuickCreate | null>(null);

  const chooseCreated = (name: 'categoryId' | 'paymentMethodId') => (id: number) =>
    setValue(name, id, { shouldDirty: true, shouldValidate: isSubmitted });

  const [startDateValue, watchedCategoryId] = watch(['startDate', 'categoryId']);
  const isDataLoading = categoriesLoading || paymentMethodsLoading;

  return (
    <AppDialog open={open} onClose={handleClose} id="recurring-expense-dialog" hasUnsavedInput={isDirty} maxWidth="sm" fullWidth fullScreen={isMobile}>
      <DialogTitle>{recurringExpense ? t('EDIT_RECURRING_EXPENSE') : t('NEW_RECURRING_EXPENSE')}</DialogTitle>

      <DialogContent>
        {isDataLoading ? (
          <Box className="loading-container">
            <CircularProgress />
          </Box>
        ) : load.failed ? (
          <LoadError onRetry={load.retry} />
        ) : (
          <form id="recurring-expense-form" onSubmit={handleSubmit(handleFormSubmit)}>
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <CategoryField
                  categories={categories ?? []}
                  value={field.value}
                  onChange={field.onChange}
                  inputRef={field.ref}
                  onAdd={() => setQuickCreate('category')}
                  error={errors.categoryId?.message}
                />
              )}
            />

            <Controller
              name="paymentMethodId"
              control={control}
              render={({ field }) => (
                <PaymentMethodField
                  paymentMethods={paymentMethods ?? []}
                  value={field.value}
                  onChange={field.onChange}
                  inputRef={field.ref}
                  onAdd={() => setQuickCreate('paymentMethod')}
                  error={errors.paymentMethodId?.message}
                />
              )}
            />

            <Box className="amount-currency-row">
              <Controller
                name="amount"
                control={control}
                render={({ field }) => (
                  <AmountField
                    {...field}
                    label={t('AMOUNT')}
                    fullWidth
                    error={!!errors.amount}
                    helperText={errors.amount ? t(errors.amount.message || '') : ''}
                    className="form-field amount-field"
                  />
                )}
              />

              <Controller
                name="currency"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label={t('CURRENCY')}
                    error={!!errors.currency}
                    helperText={errors.currency ? t(errors.currency.message || '') : ''}
                    className="form-field currency-field"
                  >
                    {Object.values(Currency).map((c) => (
                      <MenuItem key={c} value={c}>{c}</MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Box>

            <Controller
              name="frequency"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label={t('FREQUENCY')}
                  fullWidth
                  error={!!errors.frequency}
                  helperText={errors.frequency ? t(errors.frequency.message || '') : ''}
                  className="form-field"
                >
                  {Object.values(RecurrenceFrequency).map((f) => (
                    <MenuItem key={f} value={f}>{t(f)}</MenuItem>
                  ))}
                </TextField>
              )}
            />

            <Box className="dates-row">
              <Controller
                name="startDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    label={t('START_DATE')}
                    value={field.value}
                    minDate={recurringExpense ? undefined : today}
                    onChange={(date) => field.onChange(date)}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        error: !!errors.startDate,
                        helperText: errors.startDate ? t(errors.startDate.message || '') : '',
                        className: 'form-field',
                      },
                    }}
                  />
                )}
              />

              <Controller
                name="endDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    label={t('END_DATE')}
                    value={field.value || null}
                    minDate={startDateValue}
                    onChange={(date) => field.onChange(date)}
                    slotProps={{
                      field: { clearable: true },
                      textField: {
                        fullWidth: true,
                        error: !!errors.endDate,
                        helperText: errors.endDate ? t(errors.endDate.message || '') : t('RECURRING_END_DATE_HELPER'),
                        className: 'form-field',
                      },
                    }}
                  />
                )}
              />
            </Box>

            <Controller
              name="place"
              control={control}
              render={({ field }) => <PlaceField value={field.value} onChange={field.onChange} />}
            />

            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label={t('DESCRIPTION')}
                  fullWidth
                  multiline
                  maxRows={4}
                  className="form-field"
                  placeholder={t('DESCRIPTION_PLACEHOLDER')}
                />
              )}
            />
            {canBeWant(categories, watchedCategoryId) && (
              <Controller
                name="isWant"
                control={control}
                render={({ field: { value, ...field } }) => <WantSwitch {...field} checked={value} />}
              />
            )}
          </form>
        )}
      </DialogContent>

      <DialogActions className="dialog-actions">
        <Button onClick={handleClose} disabled={isLoading} className="cancel-button">
          {t('CANCEL')}
        </Button>
        <Button
          type="submit"
          form="recurring-expense-form"
          variant="contained"
          color="primary"
          disabled={isLoading || isDataLoading || load.failed}
          className="submit-button"
        >
          {isLoading ? <CircularProgress size={24} /> : recurringExpense ? t('UPDATE') : t('CREATE')}
        </Button>
      </DialogActions>

      <QuickCreateDialogs
        open={quickCreate}
        onClose={() => setQuickCreate(null)}
        onCategoryCreated={chooseCreated('categoryId')}
        onPaymentMethodCreated={chooseCreated('paymentMethodId')}
      />
    </AppDialog>
  );
}

export default RecurringExpenseDialog;
