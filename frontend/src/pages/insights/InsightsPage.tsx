import './insights-page.scss';
import { useState } from 'react';
import { Box, Button, Container, Tab, Tabs, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import TrendReportDialog, { type TrendReportFormData } from '../../components/trend-report-dialog/TrendReportDialog';
import { useMergedSearchParams } from '../../hooks/useMergedSearchParams';
import { useCreateTrendReport } from '../../services/trendReportService';
import FrequencyTab from './frequency/FrequencyTab';
import PlacesTab from './places/PlacesTab';
import TrendsTab from './trends/TrendsTab';
import WantsTab from './wants/WantsTab';

const TRENDS = 'trends';
const FREQUENCY = 'frequency';
const PLACES = 'places';
const WANTS = 'wants';
const TABS = [TRENDS, FREQUENCY, PLACES, WANTS];

const InsightsPage = () => {
  const { t } = useTranslation();
  const [searchParams, mergeSearchParams] = useMergedSearchParams();
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const createMutation = useCreateTrendReport();

  const shownTab = TABS.find((tab) => tab === searchParams.get('tab')) ?? TRENDS;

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
      <Container maxWidth="md" id="insights-page">
        <Box className="page-header">
          <Typography variant="h5" component="h1" color="text.primary" fontWeight="600" className="page-title">
            {t('INSIGHTS')}
          </Typography>
          {shownTab === TRENDS && (
            <Button
              variant="contained"
              color="primary"
              onClick={() => setReportDialogOpen(true)}
              className="add-button"
              startIcon={<FontAwesomeIcon icon={faPlus} />}
            >
              {t('NEW_TREND_REPORT')}
            </Button>
          )}
        </Box>

        <Tabs
          value={shownTab}
          onChange={(_, tab: string) => mergeSearchParams({ tab: tab === TRENDS ? null : tab })}
          variant="fullWidth"
          className="insights-tabs"
          textColor="inherit"
          indicatorColor="primary"
          aria-label={t('INSIGHTS')}
        >
          <Tab value={TRENDS} label={t('INSIGHTS_TAB_TRENDS')} />
          <Tab value={FREQUENCY} label={t('INSIGHTS_TAB_FREQUENCY')} />
          <Tab value={PLACES} label={t('INSIGHTS_TAB_PLACES')} />
          <Tab value={WANTS} label={t('INSIGHTS_TAB_WANTS')} />
        </Tabs>

        {shownTab === TRENDS && <TrendsTab />}
        {shownTab === FREQUENCY && <FrequencyTab />}
        {shownTab === PLACES && <PlacesTab />}
        {shownTab === WANTS && <WantsTab />}
      </Container>

      <TrendReportDialog
        open={reportDialogOpen}
        onClose={() => setReportDialogOpen(false)}
        onSubmit={handleDialogSubmit}
        isLoading={createMutation.isPending}
      />
    </>
  );
};

export default InsightsPage;
