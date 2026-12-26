import type { CSSProperties } from 'react';
import { Box, List, ListItem, ListItemButton, Paper, Typography, useTheme } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/empty-state/EmptyState';
import HelpHint from '../../../components/help-hint/HelpHint';
import { BudgetPeriod } from '../../../enums/BudgetPeriod';
import { useToday } from '../../../hooks/useToday';
import { categorySource } from '../../../services/categoryStatisticsService';
import type { PeriodComparison } from '../../../types/periods';
import { formatExactAmount } from '../../../utils/budgets';
import { formatPreviousCount, getCategoryUsage, rankByFrequency } from '../../../utils/frequency';
import { categoryRecordsPath } from '../../../utils/categoryFilters';
import PeriodComparisonView from '../period-comparison/PeriodComparisonView';

const PERIODS = Object.values(BudgetPeriod);

const FrequencyRows = ({ comparison }: { comparison: PeriodComparison }) => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const today = useToday();
  const { days, statistics } = comparison;
  const ranking = rankByFrequency(statistics.categories);

  if (ranking.length === 0) {
    return <EmptyState title={t('FREQUENCY_EMPTY')} />;
  }

  return (
    <Paper className="frequency-panel">
      <List disablePadding>
        {ranking.map(({ categoryId, categoryName, color, recordCount, totalAmount }) => {
          const { previousCount } = getCategoryUsage(comparison, categoryId);
          const share = (recordCount / ranking[0].recordCount) * 100;
          const rowStyle = { '--category-color': color ?? theme.palette.secondary.main, '--share': `${share}%` };

          return (
            <ListItem key={categoryId} disablePadding>
              <ListItemButton
                component={RouterLink}
                to={categoryRecordsPath(categoryId, days)}
                className="frequency-row"
                style={rowStyle as CSSProperties}
              >
                <Box className="frequency-line">
                  <Typography className="frequency-name">{categoryName}</Typography>
                  <Typography className="frequency-count">{recordCount}<small>×</small></Typography>
                  <FontAwesomeIcon icon={faChevronRight} className="chevron-icon" />
                </Box>
                <Box component="span" className="frequency-bar" />
                <Box className="frequency-line frequency-details">
                  <span>{formatExactAmount(totalAmount, statistics.currency)}</span>
                  <span>{formatPreviousCount(previousCount, comparison, today, i18n.language, t)}</span>
                </Box>
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
    </Paper>
  );
};

/** The expense categories by how often they were used in a week, month or year. */
const FrequencyRanking = () => {
  const { t } = useTranslation();

  return (
    <Box component="section" className="frequency-section">
      <Box className="with-help">
        <Typography variant="overline" component="h2" color="text.secondary">{t('FREQUENCY_TITLE')}</Typography>
        <HelpHint about={t('FREQUENCY_TITLE')}>{t('FREQUENCY_HELP')}</HelpHint>
      </Box>
      <PeriodComparisonView source={categorySource} periods={PERIODS}>
        {(comparison) => <FrequencyRows comparison={comparison} />}
      </PeriodComparisonView>
    </Box>
  );
};

export default FrequencyRanking;
