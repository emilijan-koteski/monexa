import './challenge-details-page.scss';
import { useState } from 'react';
import { Box, Button, CircularProgress, Container, Paper, Typography } from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { isUnavailableError } from '../../../api/requestError';
import ChallengeChart from '../../../components/challenge-chart/ChallengeChart';
import ChallengeDialog from '../../../components/challenge-dialog/ChallengeDialog';
import ChallengeStanding from '../../../components/challenge-standing/ChallengeStanding';
import ConfirmationDialog from '../../../components/confirmation-dialog/ConfirmationDialog';
import DetailsHeader from '../../../components/details-header/DetailsHeader';
import EmptyState from '../../../components/empty-state/EmptyState';
import LoadError from '../../../components/load-error/LoadError';
import { useToday } from '../../../hooks/useToday';
import { FREQUENCY_PATH } from '../../../navigation/appHistory';
import { useAppNavigation } from '../../../navigation/useAppNavigation';
import { useCategories } from '../../../services/categoryService';
import { useChallenge, useDeleteChallenge } from '../../../services/challengeService';
import { getChallengeTitle } from '../../../utils/challenges';
import { categoryRecordsPath } from '../../../utils/categoryFilters';
import { formatPeriodDates } from '../../../utils/periods';
import { combineLoads } from '../../../utils/queryLoads';

const ChallengeDetailsPage = () => {
  const { t, i18n } = useTranslation();
  const { goBack, goBackTo } = useAppNavigation();
  const { challengeId } = useParams<{ challengeId: string }>();
  const today = useToday();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const id = Number(challengeId);
  const challengeQuery = useChallenge(id);
  const categoriesQuery = useCategories();
  const load = combineLoads(challengeQuery, categoriesQuery);
  const { data: challenge } = challengeQuery;
  const { data: categories } = categoriesQuery;
  const deleteMutation = useDeleteChallenge();

  const challengeIsMissing = !Number.isSafeInteger(id) || id <= 0 || isUnavailableError(challengeQuery.error);
  const handleBack = () => goBack(FREQUENCY_PATH);

  const handleDeleteConfirm = async () => {
    try {
      await deleteMutation.mutateAsync(id);
    } catch (error) {
      if (!isUnavailableError(error)) {
        toast.error(t('CHALLENGE_DELETE_ERROR'));
        return;
      }
    }
    toast.success(t('CHALLENGE_DELETED'));
    setDeleteDialogOpen(false);
    goBackTo(FREQUENCY_PATH);
  };

  if (challengeIsMissing) {
    return (
      <Container maxWidth="md" id="challenge-details-page">
        <EmptyState
          title={t('CHALLENGE_NOT_FOUND')}
          titleComponent="h1"
          actions={<Button variant="outlined" onClick={() => goBackTo(FREQUENCY_PATH)}>{t('CHALLENGE_GO_TO_CHALLENGES')}</Button>}
        />
      </Container>
    );
  }

  if (!challenge || !categories) {
    return (
      <Container maxWidth="md" id="challenge-details-page">
        <DetailsHeader title={t('CHALLENGES')} onBack={handleBack} />
        {load.failed ? (
          <LoadError onRetry={load.retry} />
        ) : (
          <Box className="loading-container">
            <CircularProgress />
          </Box>
        )}
      </Container>
    );
  }

  const { categoryId, period, current, history, results } = challenge;
  const used = t('CHALLENGE_USED', { used: current.count, count: current.limit });

  return (
    <>
      <Container maxWidth="md" id="challenge-details-page">
        <DetailsHeader
          title={getChallengeTitle(challenge, categories, t)}
          onBack={handleBack}
          edit={{ label: t('CHALLENGE_EDIT'), onClick: () => setEditDialogOpen(true) }}
          remove={{ label: t('CHALLENGE_DELETE'), onClick: () => setDeleteDialogOpen(true) }}
        />

        <Paper className="panel">
          <Typography variant="body2" color="text.secondary">
            {t(period)} · {formatPeriodDates(period, current, today, i18n.language)}
          </Typography>
          <ChallengeStanding period={current} caption={`${used} · ${t('DAYS_LEFT', { count: current.daysLeft })}`} size="large" />
        </Paper>

        <Paper component="section" className="panel">
          <Box className="panel-head">
            <Typography variant="subtitle1" component="h2" fontWeight={600}>{t(`CHALLENGE_TIMES_EACH_${period}`)}</Typography>
            <Box className="legend">
              <span className="legend-bar">{t('CHALLENGE_CHART_TIMES')}</span>
              <span className="legend-line">{t('CHALLENGE_CHART_LIMIT')}</span>
            </Box>
          </Box>
          <ChallengeChart repeat={period} history={history} />
          {results.finished > 0 && (
            <Typography variant="body2" color="text.secondary">
              {t(`CHALLENGE_KEPT_${period}`, { kept: results.kept, count: results.finished })}
            </Typography>
          )}
          <Button component={RouterLink} to={categoryRecordsPath(categoryId, current)} className="records-link">
            {t('VIEW_RECORDS')}
          </Button>
        </Paper>
      </Container>

      <ChallengeDialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} challenge={challenge} />

      <ConfirmationDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteMutation.isPending}
        title="CHALLENGE_DELETE_TITLE"
        message="CHALLENGE_DELETE_MESSAGE"
        confirmText="DELETE"
        confirmColor="error"
      />
    </>
  );
};

export default ChallengeDetailsPage;
