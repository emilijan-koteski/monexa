import { Box, CircularProgress, DialogContent } from '@mui/material';
import { BudgetPeriod } from '../../enums/BudgetPeriod';
import { useToday } from '../../hooks/useToday';
import { useCategories } from '../../services/categoryService';
import { usePeriodComparison } from '../../services/categoryStatisticsService';
import { useChallenges } from '../../services/challengeService';
import type { Challenge, ChallengeRepeat, CreateChallengeRequest } from '../../types/challenges';
import { periodAround } from '../../utils/periods';
import { combineLoads } from '../../utils/queryLoads';
import LoadError from '../load-error/LoadError';
import ChallengeForm from './ChallengeForm';

interface ChallengeDialogContentProps {
  challenge?: Challenge;
  isSaving: boolean;
  onSubmit: (data: CreateChallengeRequest, openedChallenge?: Challenge) => Promise<void>;
  onCancel: () => void;
}

const useCurrentComparison = (period: ChallengeRepeat, enabled: boolean) =>
  usePeriodComparison(period, periodAround(period, useToday()).periodStart, enabled);

/** Loads what the form needs while the dialog is open. A new challenge waits for the counts it is suggested from, an edited one does not. */
function ChallengeDialogContent({ challenge, ...formProps }: ChallengeDialogContentProps) {
  const categoriesQuery = useCategories();
  const challengesQuery = useChallenges();
  const weekQuery = useCurrentComparison(BudgetPeriod.WEEKLY, challenge?.period !== BudgetPeriod.MONTHLY);
  const monthQuery = useCurrentComparison(BudgetPeriod.MONTHLY, challenge?.period !== BudgetPeriod.WEEKLY);
  const load = challenge ? combineLoads(categoriesQuery) : combineLoads(categoriesQuery, challengesQuery, weekQuery, monthQuery);

  const { data: categories } = categoriesQuery;
  const { data: challenges } = challengesQuery;
  const isReady = challenge || (challenges && weekQuery.data && monthQuery.data);

  return categories && isReady ? (
    <ChallengeForm
      {...formProps}
      challenge={challenge}
      categories={categories}
      challenges={challenges ?? []}
      comparisons={{ [BudgetPeriod.WEEKLY]: weekQuery.data, [BudgetPeriod.MONTHLY]: monthQuery.data }}
    />
  ) : (
    <DialogContent>
      {load.failed ? <LoadError onRetry={load.retry} /> : <Box className="loading-container"><CircularProgress /></Box>}
    </DialogContent>
  );
}

export default ChallengeDialogContent;
