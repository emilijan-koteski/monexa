import './period-comparison-view.scss';
import { useRef, useState, type ReactNode } from 'react';
import { Box, CircularProgress, IconButton, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import FilterChip from '../../../components/filter-chip/FilterChip';
import LoadError from '../../../components/load-error/LoadError';
import { BudgetPeriod } from '../../../enums/BudgetPeriod';
import { useMergedSearchParams } from '../../../hooks/useMergedSearchParams';
import { useToday } from '../../../hooks/useToday';
import { usePeriodComparison } from '../../../services/categoryStatisticsService';
import type { PeriodComparison } from '../../../types/periods';
import { formatPeriodName, periodAround, shiftPeriod, toShownDays } from '../../../utils/periods';
import { combineLoads } from '../../../utils/queryLoads';

const DEFAULT_PERIOD = BudgetPeriod.MONTHLY;

interface PeriodComparisonViewProps {
  periods: readonly BudgetPeriod[];
  isOutdated?: boolean;
  children: (comparison: PeriodComparison) => ReactNode;
}

/** Lets the user choose a period, which is kept in the address, and shows what was spent in it. */
const PeriodComparisonView = ({ periods, isOutdated = false, children }: PeriodComparisonViewProps) => {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const [searchParams, mergeSearchParams] = useMergedSearchParams();
  const resultRef = useRef<HTMLDivElement>(null);
  const [heldHeight, setHeldHeight] = useState(0);

  const period = periods.find((option) => option === searchParams.get('period')) ?? DEFAULT_PERIOD;
  const days = toShownDays(period, searchParams.get('start'), today);
  const currentStart = periodAround(period, today).periodStart;
  const comparisonQuery = usePeriodComparison(period, days.periodStart);
  const load = combineLoads(comparisonQuery);
  const { data: comparison, isPlaceholderData, fetchStatus } = comparisonQuery;
  const isOffline = isPlaceholderData && fetchStatus === 'paused';
  const isUpdating = isOutdated || (isPlaceholderData && !isOffline);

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
    <>
      <Box className="period-controls">
        <Box className="period-chips">
          {periods.map((option) => (
            <FilterChip key={option} label={t(`FREQUENCY_PERIOD_${option}`)} selected={option === period} onClick={() => changePeriod(option)} />
          ))}
        </Box>
        <Box className="period-stepper">
          <IconButton size="small" onClick={() => step(-1)} aria-label={t('FREQUENCY_PREVIOUS')}>
            <FontAwesomeIcon icon={faChevronLeft} />
          </IconButton>
          <Typography component="span" className="period-name" aria-live="polite">
            {formatPeriodName(period, days, today, i18n.language)}
          </Typography>
          <IconButton size="small" onClick={() => step(1)} disabled={days.periodStart === currentStart} aria-label={t('FREQUENCY_NEXT')}>
            <FontAwesomeIcon icon={faChevronRight} />
          </IconButton>
        </Box>
      </Box>

      <Box
        ref={resultRef}
        className={`period-result ${isUpdating ? 'updating' : ''}`}
        aria-busy={isUpdating}
        style={{ minHeight: heldHeight }}
      >
        {load.failed || isOffline ? (
          <LoadError onRetry={isOffline ? comparisonQuery.refetch : load.retry} />
        ) : comparison ? (
          children(comparison)
        ) : (
          <Box className="loading-container">
            <CircularProgress />
          </Box>
        )}
      </Box>
    </>
  );
};

export default PeriodComparisonView;
