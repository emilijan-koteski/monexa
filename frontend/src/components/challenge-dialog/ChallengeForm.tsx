import { useState } from 'react';
import { Alert, Box, Button, CircularProgress, DialogActions, DialogContent, MenuItem, Switch, TextField, Typography } from '@mui/material';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { isConflictError } from '../../api/requestError';
import { BudgetPeriod } from '../../enums/BudgetPeriod';
import { CategoryType } from '../../enums/CategoryType';
import { useSingleRun } from '../../hooks/useSingleRun';
import { useToday } from '../../hooks/useToday';
import type { Challenge, ChallengeRepeat, CreateChallengeRequest } from '../../types/challenges';
import type { Category } from '../../types/models';
import type { PeriodComparison } from '../../types/periods';
import { formatExactAmount } from '../../utils/budgets';
import {
  type ChallengeOption,
  MAX_CHALLENGE_LIMIT,
  MIN_CHALLENGE_LIMIT,
  getChallengeOptions,
  getChallengeTitle,
  getMostFrequent,
  suggestChallengeLimit,
} from '../../utils/challenges';
import { formatPreviousCount, getCategoryUsage } from '../../utils/frequency';
import CountStepper from '../count-stepper/CountStepper';
import HelpHint from '../help-hint/HelpHint';
import PeriodToggle from '../period-toggle/PeriodToggle';

const PERIODS = [BudgetPeriod.WEEKLY, BudgetPeriod.MONTHLY] as const;
const PREFERRED_PERIODS = [BudgetPeriod.MONTHLY, BudgetPeriod.WEEKLY] as const;
const NO_CATEGORY = 0;
const REMINDERS_LABEL_ID = 'challenge-reminders-label';

const isLimitInRange = (limit: number): boolean => limit >= MIN_CHALLENGE_LIMIT && limit <= MAX_CHALLENGE_LIMIT;

const challengeSchema = z.object({
  categoryId: z.number(),
  period: z.enum(PERIODS),
  limit: z.string().refine((limit) => isLimitInRange(Number(limit)), 'CHALLENGE_LIMIT_RANGE'),
  reminders: z.boolean(),
});

type ChallengeFormInput = z.infer<typeof challengeSchema>;

interface ChallengeFormProps {
  challenge?: Challenge;
  categories: Category[];
  challenges: Challenge[];
  comparisons: Partial<Record<ChallengeRepeat, PeriodComparison>>;
  isSaving: boolean;
  onSubmit: (data: CreateChallengeRequest, openedChallenge?: Challenge) => Promise<void>;
  onCancel: () => void;
}

function ChallengeForm({ challenge, categories, challenges, comparisons, isSaving, onSubmit, onCancel }: ChallengeFormProps) {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const [openedChallenge] = useState(challenge);
  const [challengesAtOpening] = useState(challenges);
  const [isLimitEdited, setIsLimitEdited] = useState(false);

  const optionsFor = (repeat: ChallengeRepeat): ChallengeOption[] => {
    const periods = comparisons[repeat];
    return periods ? getChallengeOptions(periods, categories, challengesAtOpening) : [];
  };

  const newChallenge = (): ChallengeFormInput => {
    const availablePeriod = PREFERRED_PERIODS.find((repeat) => optionsFor(repeat).length > 0) ?? PREFERRED_PERIODS[0];
    const mostFrequent = getMostFrequent(optionsFor(availablePeriod));
    return {
      categoryId: mostFrequent?.category.id ?? NO_CATEGORY,
      period: availablePeriod,
      limit: mostFrequent ? String(suggestChallengeLimit(mostFrequent)) : '',
      reminders: true,
    };
  };

  const [defaultValues] = useState<ChallengeFormInput>(() => (challenge
    ? { categoryId: challenge.categoryId, period: challenge.period, limit: String(challenge.current.limit), reminders: challenge.reminders }
    : newChallenge()));
  const { control, handleSubmit, setValue, setError, clearErrors, formState: { errors, isSubmitted } } = useForm<ChallengeFormInput>({
    resolver: zodResolver(challengeSchema),
    defaultValues,
  });
  const [categoryId, period, limit] = useWatch({ control, name: ['categoryId', 'period', 'limit'] });

  const options = optionsFor(period);
  const comparison = comparisons[period];
  const usage = comparison && getCategoryUsage(comparison, categoryId);
  const currentCount = usage?.count ?? challenge?.current.count ?? 0;
  const isOverFromStart = isLimitInRange(Number(limit)) && Number(limit) < currentCount;
  const hasExpenseCategories = categories.some(({ type }) => type === CategoryType.EXPENSE);
  const canChallenge = !!openedChallenge || categoryId !== NO_CATEGORY;

  const chooseOption = (option?: ChallengeOption) => {
    clearErrors('categoryId');
    setValue('categoryId', option?.category.id ?? NO_CATEGORY);
    if (option && !isLimitEdited) {
      setValue('limit', String(suggestChallengeLimit(option)), { shouldValidate: isSubmitted });
    }
  };

  const changePeriod = (changed: ChallengeRepeat) => {
    const available = optionsFor(changed);
    setValue('period', changed);
    chooseOption(available.find(({ category }) => category.id === categoryId) ?? getMostFrequent(available));
  };

  const submit = useSingleRun(async (data: ChallengeFormInput) => {
    try {
      await onSubmit({ ...data, limit: Number(data.limit) }, openedChallenge);
    } catch (error) {
      if (isConflictError(error)) {
        setError('categoryId', { message: 'CHALLENGE_EXISTS' });
      } else {
        toast.error(t('CHALLENGE_SAVE_ERROR'));
      }
    }
  });

  return (
    <>
      <DialogContent>
        <form id="challenge-form" onSubmit={handleSubmit(submit)}>
          {openedChallenge ? (
            <TextField label={t('CATEGORY')} value={getChallengeTitle(openedChallenge, categories, t)} disabled fullWidth />
          ) : canChallenge ? (
            <TextField
              select
              fullWidth
              label={t('CATEGORY')}
              value={categoryId}
              onChange={(event) => chooseOption(options.find(({ category }) => category.id === Number(event.target.value)))}
              error={!!errors.categoryId}
              helperText={errors.categoryId?.message && t(errors.categoryId.message)}
              slotProps={{ select: { renderValue: () => options.find(({ category }) => category.id === categoryId)?.category.name } }}
            >
              {options.map(({ category, previousCount }) => (
                <MenuItem key={category.id} value={category.id} className="challenge-option">
                  <span className="challenge-option-name">{category.name}</span>
                  {comparison && (
                    <span className="challenge-option-count">{formatPreviousCount(previousCount, comparison, today, i18n.language, t)}</span>
                  )}
                </MenuItem>
              ))}
            </TextField>
          ) : (
            <Alert severity="info">{t(hasExpenseCategories ? `CHALLENGE_ALL_TAKEN_${period}` : 'CHALLENGE_NO_EXPENSE_CATEGORIES')}</Alert>
          )}

          {hasExpenseCategories && <PeriodToggle options={PERIODS} value={period} onChange={changePeriod} disabled={!!openedChallenge} />}

          {canChallenge && (
            <>
              <Box className="limit-group">
                <Controller
                  name="limit"
                  control={control}
                  render={({ field }) => (
                    <CountStepper
                      inputRef={field.ref}
                      label={t('CHALLENGE_AT_MOST')}
                      unit={t(`CHALLENGE_TIMES_PER_${period}`, { count: Number(limit) })}
                      value={field.value}
                      onChange={(value) => {
                        setIsLimitEdited(true);
                        field.onChange(value);
                      }}
                      min={MIN_CHALLENGE_LIMIT}
                      max={MAX_CHALLENGE_LIMIT}
                      decreaseLabel={t('CHALLENGE_FEWER')}
                      increaseLabel={t('CHALLENGE_MORE')}
                      errorText={errors.limit?.message && t(errors.limit.message)}
                    />
                  )}
                />
                <Typography variant="body2" color="text.secondary" className="usage-line">
                  {comparison && usage && t(`CHALLENGE_USAGE_${period}`, {
                    count: usage.previousCount,
                    amount: formatExactAmount(usage.previousAmount, comparison.previousStatistics.currency),
                    now: usage.count,
                  })}
                </Typography>
                {isOverFromStart && (
                  <Alert severity="warning">
                    {t('CHALLENGE_OVER_FROM_START', { used: currentCount, period: t(`CHALLENGE_THIS_${period}`) })}
                  </Alert>
                )}
              </Box>

              <Box className="reminders-row">
                <Typography component="span" id={REMINDERS_LABEL_ID}>{t('CHALLENGE_REMINDERS')}</Typography>
                <HelpHint about={t('CHALLENGE_REMINDERS')}>{t('CHALLENGE_REMINDERS_HELP')}</HelpHint>
                <Controller
                  name="reminders"
                  control={control}
                  render={({ field: { value, ...field } }) => (
                    <Switch {...field} checked={value} edge="end" className="reminders-switch" slotProps={{ input: { 'aria-labelledby': REMINDERS_LABEL_ID } }} />
                  )}
                />
              </Box>
            </>
          )}
        </form>
      </DialogContent>

      <DialogActions className="dialog-actions">
        <Button onClick={onCancel} disabled={isSaving} className="cancel-button">{t('CANCEL')}</Button>
        <Button type="submit" form="challenge-form" variant="contained" disabled={isSaving || !canChallenge} className="submit-button">
          {isSaving ? <CircularProgress size={24} /> : t(openedChallenge ? 'UPDATE' : 'CHALLENGE_START')}
        </Button>
      </DialogActions>
    </>
  );
}

export default ChallengeForm;
