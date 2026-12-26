import { useQuery } from '@tanstack/react-query';
import { liveQuery } from '../api/liveQuery';
import type { BudgetPeriod } from '../enums/BudgetPeriod';
import type { PeriodComparison } from '../types/periods';
import { periodAround, shiftPeriod, toRecordRange } from '../utils/periods';

/** Where the statistics that are compared come from. */
export interface PeriodSource<Statistics> {
  queryKey: readonly unknown[];
  load: (range: { startDate: string; endDate: string }) => Promise<Statistics>;
}

async function comparePeriods<Statistics>(source: PeriodSource<Statistics>, period: BudgetPeriod, periodStart: string): Promise<PeriodComparison<Statistics>> {
  const days = periodAround(period, periodStart);
  const previousDays = shiftPeriod(period, periodStart, -1);
  const [statistics, previousStatistics] = await Promise.all([
    source.load(toRecordRange(days)),
    source.load(toRecordRange(previousDays)),
  ]);
  return { period, days, statistics, previousDays, previousStatistics };
}

/** Loads a period together with the one before it, and keeps showing the last result until a newly chosen period has arrived. */
export const usePeriodComparison = <Statistics>(source: PeriodSource<Statistics>, period: BudgetPeriod, periodStart: string, enabled = true) =>
  useQuery({
    queryKey: [...source.queryKey, period, periodStart],
    queryFn: () => comparePeriods(source, period, periodStart),
    enabled,
    placeholderData: (previous: PeriodComparison<Statistics> | undefined) => previous,
    ...liveQuery,
  });
