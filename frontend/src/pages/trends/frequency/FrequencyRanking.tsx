import { useRef, useState, type CSSProperties } from 'react';
import { Box, CircularProgress, IconButton, List, ListItem, ListItemButton, Paper, Typography, useTheme } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/empty-state/EmptyState';
import FilterChip from '../../../components/filter-chip/FilterChip';
import HelpHint from '../../../components/help-hint/HelpHint';
import LoadError from '../../../components/load-error/LoadError';
import { BudgetPeriod } from '../../../enums/BudgetPeriod';
import { useMergedSearchParams } from '../../../hooks/useMergedSearchParams';
import { useToday } from '../../../hooks/useToday';
import { usePeriodComparison } from '../../../services/categoryStatisticsService';
import type { PeriodComparison, PeriodDays } from '../../../types/periods';
import { formatExactAmount } from '../../../utils/budgets';
import { isApiDay } from '../../../utils/date';
import { formatPreviousCount, getCategoryUsage, rankByFrequency } from '../../../utils/frequency';
import { categoryRecordsPath, formatPeriodName, periodAround, shiftPeriod } from '../../../utils/periods';
import { combineLoads } from '../../../utils/queryLoads';

const PERIODS = Object.values(BudgetPeriod);
const DEFAULT_PERIOD = BudgetPeriod.MONTHLY;

const toPeriod = (param: string | null): BudgetPeriod => PERIODS.find((period) => period === param) ?? DEFAULT_PERIOD;

/** The period that starts on the given day, or the current one when no past period starts then. */
function toShownDays(period: BudgetPeriod, start: string | null, today: string): PeriodDays {
  if (isApiDay(start) && start <= today) {
    const days = periodAround(period, start);
    if (days.periodStart === start) {
      return days;
    }
  }
  return periodAround(period, today);
}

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

/** The expense categories by how often they were used in a week, month or year, which is kept in the address. */
const FrequencyRanking = () => {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const [searchParams, mergeSearchParams] = useMergedSearchParams();
  const resultRef = useRef<HTMLDivElement>(null);
  const [heldHeight, setHeldHeight] = useState(0);

  const period = toPeriod(searchParams.get('period'));
  const days = toShownDays(period, searchParams.get('start'), today);
  const currentStart = periodAround(period, today).periodStart;
  const comparisonQuery = usePeriodComparison(period, days.periodStart);
  const load = combineLoads(comparisonQuery);
  const { data: comparison, isPlaceholderData, fetchStatus } = comparisonQuery;
  const isOffline = isPlaceholderData && fetchStatus === 'paused';

  const changePeriod = (changed: BudgetPeriod) => {
    setHeldHeight(0);
    mergeSearchParams({ period: changed === DEFAULT_PERIOD ? null : changed, start: null });
  };

  const step = (steps: number) => {
    const { periodStart } = shiftPeriod(period, days.periodStart, steps);
    setHeldHeight(resultRef.current?.offsetHeight ?? 0);
    mergeSearchParams({ start: periodStart === currentStart ? null : periodStart });
  };

  return (
    <Box component="section" className="frequency-section">
      <Box className="with-help">
        <Typography variant="overline" component="h2" color="text.secondary">{t('FREQUENCY_TITLE')}</Typography>
        <HelpHint about={t('FREQUENCY_TITLE')}>{t('FREQUENCY_HELP')}</HelpHint>
      </Box>

      <Box className="frequency-controls">
        <Box className="frequency-chips">
          {PERIODS.map((option) => (
            <FilterChip key={option} label={t(`FREQUENCY_PERIOD_${option}`)} selected={option === period} onClick={() => changePeriod(option)} />
          ))}
        </Box>
        <Box className="frequency-stepper">
          <IconButton size="small" onClick={() => step(-1)} aria-label={t('FREQUENCY_PREVIOUS')}>
            <FontAwesomeIcon icon={faChevronLeft} />
          </IconButton>
          <Typography component="span" className="frequency-period" aria-live="polite">
            {formatPeriodName(period, days, today, i18n.language)}
          </Typography>
          <IconButton size="small" onClick={() => step(1)} disabled={days.periodStart === currentStart} aria-label={t('FREQUENCY_NEXT')}>
            <FontAwesomeIcon icon={faChevronRight} />
          </IconButton>
        </Box>
      </Box>

      <Box
        ref={resultRef}
        className={`frequency-result ${isPlaceholderData && !isOffline ? 'updating' : ''}`}
        aria-busy={isPlaceholderData && !isOffline}
        style={{ minHeight: heldHeight }}
      >
        {load.failed || isOffline ? (
          <LoadError onRetry={isOffline ? comparisonQuery.refetch : load.retry} />
        ) : comparison ? (
          <FrequencyRows comparison={comparison} />
        ) : (
          <Box className="loading-container">
            <CircularProgress />
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default FrequencyRanking;
