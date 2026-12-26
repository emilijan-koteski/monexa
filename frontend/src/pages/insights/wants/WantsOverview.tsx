import type { Ref } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/empty-state/EmptyState';
import HelpHint from '../../../components/help-hint/HelpHint';
import type { WantsSelection } from '../../../components/wants-dialog/WantsDialog';
import type { PeriodComparison } from '../../../types/periods';
import type { CategoryStatItem } from '../../../types/responses';
import { summarizeWants } from '../../../utils/wants';
import WantsCategoryList from './WantsCategoryList';
import WantsTotal from './WantsTotal';

interface WantsOverviewProps {
  comparison: PeriodComparison;
  selectedId?: number;
  selectedRowRef: Ref<HTMLDivElement>;
  onSelect: (selection: WantsSelection) => void;
}

/** The wants of a period and, below them, the categories in which nothing is marked yet. */
const WantsOverview = ({ comparison, selectedId, selectedRowRef, onSelect }: WantsOverviewProps) => {
  const { t } = useTranslation();
  const { period, days, statistics } = comparison;
  const summary = summarizeWants(statistics);
  const { marked, unmarked } = summary;

  if (marked.length + unmarked.length === 0) {
    return <EmptyState title={t('FREQUENCY_EMPTY')} />;
  }

  const listProps = {
    currency: statistics.currency,
    selectedId,
    selectedRowRef,
    onSelect: ({ categoryId, categoryName }: CategoryStatItem) => onSelect({ categoryId, categoryName, period, days }),
  };

  return (
    <Box className="wants-overview">
      {marked.length > 0 ? (
        <Box component="section" className="wants-section">
          <Box className="with-help">
            <Typography variant="overline" component="h2" color="text.secondary">{t('WANTS_TITLE')}</Typography>
            <HelpHint about={t('WANTS_TITLE')}>{t('WANTS_HELP')}</HelpHint>
          </Box>
          <WantsTotal summary={summary} comparison={comparison} />
          <Paper className="wants-panel">
            <WantsCategoryList categories={marked} {...listProps} />
          </Paper>
        </Box>
      ) : (
        <EmptyState title={t('WANTS_START_TITLE')} message={t('WANTS_START_MESSAGE')} />
      )}

      {unmarked.length > 0 && (
        <Box component="section" className="wants-section">
          <Typography variant="overline" component="h2" color="text.secondary">{t('WANTS_NONE')}</Typography>
          <Paper className="wants-panel">
            <WantsCategoryList categories={unmarked} {...listProps} />
          </Paper>
        </Box>
      )}
    </Box>
  );
};

export default WantsOverview;
