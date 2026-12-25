import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import ChallengeCard from '../../../components/challenge-card/ChallengeCard';
import EmptyState from '../../../components/empty-state/EmptyState';
import LoadError from '../../../components/load-error/LoadError';
import { useCategories } from '../../../services/categoryService';
import { useChallenges } from '../../../services/challengeService';
import { combineLoads } from '../../../utils/queryLoads';

const ChallengeList = ({ onNew }: { onNew: () => void }) => {
  const { t } = useTranslation();
  const challengesQuery = useChallenges();
  const categoriesQuery = useCategories();
  const load = combineLoads(challengesQuery, categoriesQuery);
  const { data: challenges } = challengesQuery;
  const { data: categories } = categoriesQuery;

  return (
    <Box component="section" className="frequency-section">
      <Typography variant="overline" component="h2" color="text.secondary">{t('CHALLENGES')}</Typography>
      {load.failed ? (
        <LoadError onRetry={load.retry} />
      ) : !challenges || !categories ? (
        <Box className="loading-container">
          <CircularProgress />
        </Box>
      ) : challenges.length > 0 ? (
        <Box className="challenge-grid">
          {challenges.map((challenge) => <ChallengeCard key={challenge.id} challenge={challenge} categories={categories} />)}
        </Box>
      ) : (
        <EmptyState
          title={t('CHALLENGES_EMPTY_TITLE')}
          message={t('CHALLENGES_EMPTY_MESSAGE')}
          actions={<Button variant="contained" onClick={onNew}>{t('CHALLENGE_NEW')}</Button>}
        />
      )}
    </Box>
  );
};

export default ChallengeList;
