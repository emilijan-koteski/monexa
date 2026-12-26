import './record-dialog.scss';
import { useEffect, useState } from 'react';
import { DialogTitle, DialogContent, DialogActions, Button, TextField, MenuItem, Box, CircularProgress, useMediaQuery, useTheme } from '@mui/material';
import AmountField from '../amount-field/AmountField';
import AppDialog from '../app-dialog/AppDialog';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { useForm, Controller, type PathValue } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import type { FinancialRecord } from '../../types/models';
import type { UsualRecord } from '../../types/places';
import { useCategories } from '../../services/categoryService';
import { usePaymentMethods } from '../../services/paymentMethodService';
import { useSettings } from '../../services/settingService';
import { combineLoads } from '../../utils/queryLoads';
import LoadError from '../load-error/LoadError';
import CategoryField from '../category-field/CategoryField';
import PaymentMethodField from '../payment-method-field/PaymentMethodField';
import PlaceField from '../place-field/PlaceField';
import QuickCreateDialogs, { type QuickCreate } from '../quick-create-dialogs/QuickCreateDialogs';
import SuggestionChips from '../suggestion-chips/SuggestionChips';
import UsualRecords from '../usual-records/UsualRecords';
import WantSwitch from '../want-switch/WantSwitch';
import { useRecordSuggestions } from '../../services/recordService';
import { isManagedRecord, useGroups } from '../../services/groupService';
import { useSingleRun } from '../../hooks/useSingleRun';
import { formatAmount, stripCommas } from '../../utils/amount';
import { fromApiDateTime } from '../../utils/date';
import { canBeWant } from '../../utils/wants';
import { Currency } from '../../enums/Currency';

type MethodSource = 'category' | 'usual' | 'user';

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
  description: string;
  place: string;
  date: Date;
  isWant: boolean;
}

interface RecordFormInput {
  categoryId: number;
  paymentMethodId: number;
  amount: string;
  currency: string;
  description: string;
  place: string;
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
  description: z.string(),
  place: z.string(),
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
    getValues,
    setValue,
    setFocus,
    formState: { errors, isDirty, isSubmitted },
  } = useForm<RecordFormInput>({
    resolver: zodResolver(recordSchema),
    defaultValues: {
      categoryId: 0,
      paymentMethodId: 0,
      amount: '',
      currency: settings?.currency || Currency.MKD,
      description: '',
      place: '',
      date: defaultDate || new Date(),
      isWant: false,
    },
  });

  const [methodSource, setMethodSource] = useState<MethodSource>('category');
  const [chosenUsual, setChosenUsual] = useState<UsualRecord | null>(null);

  useEffect(() => {
    if (open) {
      setMethodSource('category');
      setChosenUsual(null);
      if (record) {
        reset({
          categoryId: record.categoryId,
          paymentMethodId: record.paymentMethodId,
          amount: formatAmount(String(record.amount)),
          currency: record.currency,
          description: record.description || '',
          place: record.place || '',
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
          place: '',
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

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  const [quickCreate, setQuickCreate] = useState<QuickCreate | null>(null);
  const [categoryId, description, place] = watch(['categoryId', 'description', 'place']);
  const { data: suggestions } = useRecordSuggestions(categoryId);

  const fill = <Name extends keyof RecordFormInput>(name: Name, value: PathValue<RecordFormInput, Name>) =>
    setValue(name, value, { shouldDirty: true, shouldValidate: isSubmitted });

  const canPrefillMethod = !record && methodSource === 'category';
  const usualMethodId = suggestions?.paymentMethodId;

  useEffect(() => {
    const isStillChosen = getValues('categoryId') === categoryId;
    if (canPrefillMethod && usualMethodId && isStillChosen) {
      setValue('paymentMethodId', usualMethodId, { shouldValidate: isSubmitted });
    }
  }, [canPrefillMethod, usualMethodId, categoryId, isSubmitted, getValues, setValue]);

  const chooseCategory = (chosenId: number) => {
    setMethodSource((source) => (source === 'usual' ? 'category' : source));
    fill('categoryId', chosenId);
  };

  const chooseMethod = (paymentMethodId: number) => {
    setMethodSource('user');
    fill('paymentMethodId', paymentMethodId);
  };

  const fillUsual = (usual: UsualRecord) => {
    const textOf = (name: 'place' | 'description') => {
      const isLeftFromOther = getValues(name) === chosenUsual?.[name];
      return usual[name] ?? (isLeftFromOther ? '' : getValues(name));
    };
    fill('categoryId', usual.categoryId);
    fill('paymentMethodId', usual.paymentMethodId);
    fill('place', textOf('place'));
    fill('description', textOf('description'));
    setMethodSource('usual');
    setChosenUsual(usual);
    setFocus('amount');
  };

  const isDataLoading = categoriesLoading || paymentMethodsLoading;

  return (
    <AppDialog open={open} onClose={handleClose} id="record-dialog" hasUnsavedInput={isDirty} maxWidth="sm" fullWidth fullScreen={isMobile}>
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
            {!record && <UsualRecords categories={categories ?? []} onChoose={fillUsual} />}

            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <CategoryField
                  categories={categories ?? []}
                  value={field.value}
                  onChange={chooseCategory}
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
                  onChange={chooseMethod}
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
                render={({ field: { ref, ...field } }) => (
                  <AmountField
                    {...field}
                    inputRef={ref}
                    label={t('AMOUNT')}
                    fullWidth
                    disabled={managed}
                    error={!!errors.amount}
                    helperText={errors.amount ? t(errors.amount.message || '') : managedHint}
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
              name="place"
              control={control}
              render={({ field }) => <PlaceField value={field.value} onChange={field.onChange} />}
            />
            <SuggestionChips
              about={t('PLACE')}
              suggestions={suggestions?.places ?? []}
              value={place}
              onChoose={(suggestion) => fill('place', suggestion)}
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
            <SuggestionChips
              about={t('DESCRIPTION')}
              suggestions={suggestions?.descriptions ?? []}
              value={description}
              onChoose={(suggestion) => fill('description', suggestion)}
            />

            {canBeWant(categories, categoryId) && (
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

      <QuickCreateDialogs
        open={quickCreate}
        onClose={() => setQuickCreate(null)}
        onCategoryCreated={chooseCategory}
        onPaymentMethodCreated={chooseMethod}
      />
    </AppDialog>
  );
}

export default RecordDialog;
