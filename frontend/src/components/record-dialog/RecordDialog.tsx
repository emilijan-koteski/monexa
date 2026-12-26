import './record-dialog.scss';
import { useEffect, useState } from 'react';
import { DialogTitle, DialogContent, DialogActions, Button, TextField, Autocomplete, MenuItem, Box, Chip, Skeleton, CircularProgress, Link, useMediaQuery, useTheme } from '@mui/material';
import AppDialog from '../app-dialog/AppDialog';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import type { FinancialRecord } from '../../types/models';
import { useCategories, useCreateCategory } from '../../services/categoryService';
import { usePaymentMethods, useCreatePaymentMethod } from '../../services/paymentMethodService';
import { useSettings } from '../../services/settingService';
import { combineLoads } from '../../utils/queryLoads';
import LoadError from '../load-error/LoadError';
import WantSwitch from '../want-switch/WantSwitch';
import { useDescriptionSuggestions } from '../../services/recordService';
import { isManagedRecord, useGroups } from '../../services/groupService';
import { useSingleRun } from '../../hooks/useSingleRun';
import { formatAmount, stripCommas } from '../../utils/amount';
import { fromApiDateTime } from '../../utils/date';
import { truncateText } from '../../utils/string';
import { canBeWant } from '../../utils/wants';
import { Currency } from '../../enums/Currency';
import CategoryDialog from '../category-dialog/CategoryDialog';
import type { CategoryFormData } from '../category-dialog/CategoryDialog';
import PaymentTypeDialog from '../payment-type-dialog/PaymentTypeDialog';
import type { PaymentTypeFormData } from '../payment-type-dialog/PaymentTypeDialog';

interface RecordDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: RecordFormData) => void | Promise<void>;
  record?: FinancialRecord | null;
  isLoading?: boolean;
  defaultDate?: Date;
}

export interface RecordFormData {
  categoryId: number;
  paymentMethodId: number;
  amount: number;
  currency: string;
  description?: string;
  date: Date;
  isWant: boolean;
}

interface RecordFormInput {
  categoryId: number;
  paymentMethodId: number;
  amount: string;
  currency: string;
  description?: string;
  date: Date;
  isWant: boolean;
}

const recordSchema = z.object({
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
  description: z.string().optional(),
  date: z.date(),
  isWant: z.boolean(),
});

function RecordDialog({ open, onClose, onSubmit, record, isLoading = false, defaultDate }: RecordDialogProps) {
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
  const managed = !!record && isManagedRecord(record);
  const { data: groups } = useGroups(managed);
  const managedHint = managed
    ? t('GROUP_RECORD_MANAGED_HINT', { name: groups?.find((group) => group.id === record?.groupId)?.name ?? t('GROUP_SHARED') })
    : '';

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RecordFormInput>({
    resolver: zodResolver(recordSchema),
    defaultValues: {
      categoryId: 0,
      paymentMethodId: 0,
      amount: '',
      currency: settings?.currency || Currency.MKD,
      description: '',
      date: defaultDate || new Date(),
      isWant: false,
    },
  });

  useEffect(() => {
    if (open) {
      if (record) {
        reset({
          categoryId: record.categoryId,
          paymentMethodId: record.paymentMethodId,
          amount: formatAmount(String(record.amount)),
          currency: record.currency,
          description: record.description || '',
          date: fromApiDateTime(record.date),
          isWant: record.isWant ?? false,
        });
      } else {
        reset({
          categoryId: 0,
          paymentMethodId: 0,
          amount: '',
          currency: settings?.currency || Currency.MKD,
          description: '',
          date: defaultDate || new Date(),
          isWant: false,
        });
      }
    }
  }, [open, record, settings, reset, defaultDate]);

  const submitOnce = useSingleRun(onSubmit);

  const handleFormSubmit = (data: RecordFormInput) =>
    submitOnce({
      ...data,
      amount: Number(stripCommas(data.amount)),
      isWant: data.isWant && canBeWant(categories, data.categoryId),
    });

  const handleAmountFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select();
  };

  const handleAmountChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    field: { onChange: (value: string) => void },
  ) => {
    const raw = stripCommas(e.target.value);
    if (raw === '' || /^\d*\.?\d{0,2}$/.test(raw)) {
      const cleaned = raw.replace(/^0+(\d)/, '$1');
      field.onChange(formatAmount(cleaned));
    }
  };

  const handleAmountBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
    field: { onBlur: () => void; onChange: (value: string) => void },
  ) => {
    field.onBlur();
    const raw = stripCommas(e.target.value);
    if (raw.includes('.')) {
      const trimmed = raw.replace(/\.?0+$/, '');
      field.onChange(formatAmount(trimmed));
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [paymentMethodDialogOpen, setPaymentMethodDialogOpen] = useState(false);

  const createCategoryMutation = useCreateCategory();
  const createPaymentMethodMutation = useCreatePaymentMethod();

  const handleCategoryCreate = async (data: CategoryFormData) => {
    try {
      const newCategory = await createCategoryMutation.mutateAsync(data);
      setValue('categoryId', newCategory.id);
      setCategoryDialogOpen(false);
      toast.success(t('QUICK_CATEGORY_CREATED'));
    } catch {
      toast.error(t('QUICK_CATEGORY_CREATE_ERROR'));
    }
  };

  const handlePaymentMethodCreate = async (data: PaymentTypeFormData) => {
    try {
      const newMethod = await createPaymentMethodMutation.mutateAsync(data);
      setValue('paymentMethodId', newMethod.id);
      setPaymentMethodDialogOpen(false);
      toast.success(t('QUICK_PAYMENT_METHOD_CREATED'));
    } catch {
      toast.error(t('QUICK_PAYMENT_METHOD_CREATE_ERROR'));
    }
  };

  const watchedCategoryId = watch('categoryId');
  const { data: suggestions, isLoading: suggestionsLoading } = useDescriptionSuggestions(watchedCategoryId);

  const isDataLoading = categoriesLoading || paymentMethodsLoading;

  return (
    <AppDialog open={open} onClose={handleClose} id="record-dialog" maxWidth="sm" fullWidth fullScreen={isMobile}>
      <DialogTitle>{record ? t('EDIT_RECORD') : t('NEW_RECORD')}</DialogTitle>

      <DialogContent>
        {isDataLoading ? (
          <Box className="loading-container">
            <CircularProgress />
          </Box>
        ) : load.failed ? (
          <LoadError onRetry={load.retry} />
        ) : (
          <form id="record-form" onSubmit={handleSubmit(handleFormSubmit)}>
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <Autocomplete
                  options={categories || []}
                  getOptionLabel={(option) => option.name}
                  value={categories?.find((c) => c.id === field.value) || null}
                  onChange={(_, newValue) => field.onChange(newValue ? newValue.id : 0)}
                  fullWidth
                  className="form-field"
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label={t('CATEGORY')}
                      error={!!errors.categoryId}
                      helperText={errors.categoryId ? t(errors.categoryId.message || '') : ''}
                    />
                  )}
                />
              )}
            />
            <Link
              component="button"
              type="button"
              variant="caption"
              underline="none"
              className="quick-create-link"
              onClick={() => setCategoryDialogOpen(true)}
            >
              <FontAwesomeIcon icon={faPlus} className="quick-create-icon" />
              {t('ADD_NEW_CATEGORY')}
            </Link>

            <Controller
              name="paymentMethodId"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label={t('PAYMENT_METHOD')}
                  fullWidth
                  error={!!errors.paymentMethodId}
                  helperText={
                    errors.paymentMethodId ? t(errors.paymentMethodId.message || '') : ''
                  }
                  className="form-field"
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  value={field.value || ''}
                >
                  {paymentMethods?.map((method) => (
                    <MenuItem key={method.id} value={method.id}>
                      {method.name}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <Link
              component="button"
              type="button"
              variant="caption"
              underline="none"
              className="quick-create-link"
              onClick={() => setPaymentMethodDialogOpen(true)}
            >
              <FontAwesomeIcon icon={faPlus} className="quick-create-icon" />
              {t('ADD_NEW_PAYMENT_METHOD')}
            </Link>

            <Box className="amount-currency-row">
              <Controller
                name="amount"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label={t('AMOUNT')}
                    fullWidth
                    disabled={managed}
                    error={!!errors.amount}
                    helperText={errors.amount ? t(errors.amount.message || '') : managedHint}
                    className="form-field amount-field"
                    slotProps={{
                      htmlInput: {
                        inputMode: 'decimal',
                      },
                    }}
                    onFocus={handleAmountFocus}
                    onChange={(e) => handleAmountChange(e, field)}
                    onBlur={(e) => handleAmountBlur(e, field)}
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
                    disabled={managed}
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
              name="date"
              control={control}
              render={({ field }) => (
                <DatePicker
                  label={t('DATE')}
                  value={field.value}
                  onChange={(date) => field.onChange(date)}
                  disabled={managed}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      error: !!errors.date,
                      helperText: errors.date ? t(errors.date.message || '') : '',
                      className: 'form-field',
                    },
                  }}
                />
              )}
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
                  rows={3}
                  error={!!errors.description}
                  helperText={errors.description ? t(errors.description.message || '') : ''}
                  className="form-field"
                  placeholder={t('DESCRIPTION_PLACEHOLDER')}
                />
              )}
            />

            {watchedCategoryId > 0 && (
              <Box className="description-suggestions">
                {suggestionsLoading ? (
                  <>
                    {[1, 2, 3].map((i) => (
                      <Skeleton
                        key={i}
                        variant="rounded"
                        width={70 + i * 15}
                        height={24}
                        className="suggestion-skeleton"
                      />
                    ))}
                  </>
                ) : (
                  suggestions?.map((suggestion) => (
                    <Chip
                      key={suggestion}
                      label={truncateText(suggestion, 18)}
                      size="small"
                      variant="outlined"
                      onClick={() => setValue('description', suggestion)}
                      className="suggestion-chip"
                    />
                  ))
                )}
              </Box>
            )}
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
          form="record-form"
          variant="contained"
          color="primary"
          disabled={isLoading || isDataLoading || load.failed}
          className="submit-button"
        >
          {isLoading ? <CircularProgress size={24} /> : record ? t('UPDATE') : t('CREATE')}
        </Button>
      </DialogActions>

      <CategoryDialog
        open={categoryDialogOpen}
        onClose={() => setCategoryDialogOpen(false)}
        onSubmit={handleCategoryCreate}
        isLoading={createCategoryMutation.isPending}
      />

      <PaymentTypeDialog
        open={paymentMethodDialogOpen}
        onClose={() => setPaymentMethodDialogOpen(false)}
        onSubmit={handlePaymentMethodCreate}
        isLoading={createPaymentMethodMutation.isPending}
      />
    </AppDialog>
  );
}

export default RecordDialog;
