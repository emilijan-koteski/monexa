import './trends-page.scss';
import { useState } from 'react';
import { Box, Button, Container, Tab, Tabs, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import ChallengeDialog from '../../components/challenge-dialog/ChallengeDialog';
import TrendReportDialog, { type TrendReportFormData } from '../../components/trend-report-dialog/TrendReportDialog';
import { useMergedSearchParams } from '../../hooks/useMergedSearchParams';
import { useCreateTrendReport } from '../../services/trendReportService';
import FrequencyTab from './frequency/FrequencyTab';
import ReportsTab from './reports/ReportsTab';

const REPORTS = 'reports';
const FREQUENCY = 'frequency';

const TrendsPage = () => {
  const { t } = useTranslation();
  const [searchParams, mergeSearchParams] = useMergedSearchParams();
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [challengeDialogOpen, setChallengeDialogOpen] = useState(false);
  const createMutation = useCreateTrendReport();

  const isFrequency = searchParams.get('tab') === FREQUENCY;
  const openChallengeDialog = () => setChallengeDialogOpen(true);

  const handleDialogSubmit = async (data: TrendReportFormData) => {
    try {
      await createMutation.mutateAsync({
        title: data.title || undefined,
        description: data.description || undefined,
        color: data.color || undefined,
        categoryIds: data.categoryIds,
      });
      toast.success(t('TREND_REPORT_CREATED_SUCCESS'));
      setReportDialogOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('TREND_REPORT_SAVE_ERROR'));
    }
  };

  return (
    <>
      <Container maxWidth="md" id="trends-page">
        <Box className="page-header">
          <Typography variant="h5" component="h1" color="text.primary" fontWeight="600" className="page-title">
            {t('TRENDS')}
          </Typography>
          <Button
            variant="contained"
            color="primary"
            onClick={isFrequency ? openChallengeDialog : () => setReportDialogOpen(true)}
            className="add-button"
            startIcon={<FontAwesomeIcon icon={faPlus} />}
            aria-label={t(isFrequency ? 'CHALLENGE_NEW' : 'NEW_TREND_REPORT')}
          >
            {t('NEW')}
          </Button>
        </Box>

        <Tabs
          value={isFrequency ? FREQUENCY : REPORTS}
          onChange={(_, tab: string) => mergeSearchParams({ tab: tab === FREQUENCY ? FREQUENCY : null })}
          variant="fullWidth"
          className="trends-tabs"
          textColor="inherit"
          indicatorColor="primary"
          aria-label={t('TRENDS')}
        >
          <Tab value={REPORTS} label={t('TRENDS_TAB_REPORTS')} />
          <Tab value={FREQUENCY} label={t('TRENDS_TAB_FREQUENCY')} />
        </Tabs>

        {isFrequency ? <FrequencyTab onNewChallenge={openChallengeDialog} /> : <ReportsTab />}
      </Container>

      <TrendReportDialog
        open={reportDialogOpen}
        onClose={() => setReportDialogOpen(false)}
        onSubmit={handleDialogSubmit}
        isLoading={createMutation.isPending}
      />

      <ChallengeDialog open={challengeDialogOpen} onClose={() => setChallengeDialogOpen(false)} />
    </>
  );
};

export default TrendsPage;
