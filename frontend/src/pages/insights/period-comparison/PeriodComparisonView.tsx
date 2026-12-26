import './period-comparison-view.scss';
import { useRef, useState, type ReactNode } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import FilterChip from '../../../components/filter-chip/FilterChip';
import LoadError from '../../../components/load-error/LoadError';
import PeriodStepper from '../../../components/period-stepper/PeriodStepper';
import { BudgetPeriod } from '../../../enums/BudgetPeriod';
import { useMergedSearchParams } from '../../../hooks/useMergedSearchParams';
import { useToday } from '../../../hooks/useToday';
import { usePeriodComparison, type PeriodSource } from '../../../services/periodComparison';
import type { PeriodComparison, PeriodDays } from '../../../types/periods';
import { periodAround, toShownDays } from '../../../utils/periods';
import { combineLoads, describeKeptData } from '../../../utils/queryLoads';

const DEFAULT_PERIOD = BudgetPeriod.MONTHLY;

interface PeriodComparisonViewProps<Statistics> {
  source: PeriodSource<Statistics>;
  periods: readonly BudgetPeriod[];
  isOutdated?: boolean;
  children: (comparison: PeriodComparison<Statistics>) => ReactNode;
}

/** Lets the user choose a period, which is kept in the address, and shows what was spent in it. */
const PeriodComparisonView = <Statistics,>({ source, periods, isOutdated = false, children }: PeriodComparisonViewProps<Statistics>) => {
  const { t } = useTranslation();
  const today = useToday();
  const [searchParams, mergeSearchParams] = useMergedSearchParams();
  const resultRef = useRef<HTMLDivElement>(null);
  const [heldHeight, setHeldHeight] = useState(0);

  const period = periods.find((option) => option === searchParams.get('period')) ?? DEFAULT_PERIOD;
  const days = toShownDays(period, searchParams.get('start'), today);
  const currentStart = periodAround(period, today).periodStart;
  const comparisonQuery = usePeriodComparison(source, period, days.periodStart);
  const load = combineLoads(comparisonQuery);
  const { data: comparison } = comparisonQuery;
  const { isOffline, isUpdating: isLoadingPeriod } = describeKeptData(comparisonQuery);
  const isUpdating = isOutdated || isLoadingPeriod;

  const changePeriod = (changed: BudgetPeriod) => {
    setHeldHeight(0);
    mergeSearchParams({ period: changed === DEFAULT_PERIOD ? null : changed, start: null });
  };

  const step = ({ periodStart }: PeriodDays) => {
    setHeldHeight(resultRef.current?.offsetHeight ?? 0);
    mergeSearchParams({ start: periodStart === currentStart ? null : periodStart });
  };

  return (
    <>
      <Box className="period-controls">
        <Box className="period-chips">
          {periods.map((option) => (
            <FilterChip key={option} label={t(`PERIOD_${option}`)} selected={option === period} onClick={() => changePeriod(option)} />
          ))}
        </Box>
        <PeriodStepper period={period} days={days} onChange={step} />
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
