import { addMonths, addWeeks, addYears, endOfMonth, endOfWeek, endOfYear, format, startOfMonth, startOfWeek, startOfYear } from 'date-fns';
import { BudgetPeriod } from '../enums/BudgetPeriod';
import type { PeriodDays } from '../types/periods';
import { fromApiDay, isApiDay, toApiDay } from './date';
import { dateLocale } from './groups';

interface CalendarRules {
  startOf: (day: Date) => Date;
  endOf: (day: Date) => Date;
  add: (day: Date, amount: number) => Date;
}

const FROM_MONDAY = { weekStartsOn: 1 } as const;

const CALENDAR: Record<BudgetPeriod, CalendarRules> = {
  [BudgetPeriod.WEEKLY]: {
    startOf: (day) => startOfWeek(day, FROM_MONDAY),
    endOf: (day) => endOfWeek(day, FROM_MONDAY),
    add: addWeeks,
  },
  [BudgetPeriod.MONTHLY]: { startOf: startOfMonth, endOf: endOfMonth, add: addMonths },
  [BudgetPeriod.YEARLY]: { startOf: startOfYear, endOf: endOfYear, add: addYears },
};

const daysAround = (period: BudgetPeriod, day: Date): PeriodDays => ({
  periodStart: toApiDay(CALENDAR[period].startOf(day)),
  periodEnd: toApiDay(CALENDAR[period].endOf(day)),
});

/** The week from Monday, the month or the year that a day lies in. */
export const periodAround = (period: BudgetPeriod, day: string): PeriodDays => daysAround(period, fromApiDay(day));

/** The period a number of steps after the one that starts on the given day, or before it when negative. */
export const shiftPeriod = (period: BudgetPeriod, periodStart: string, steps: number): PeriodDays =>
  daysAround(period, CALENDAR[period].add(fromApiDay(periodStart), steps));

/** The period that starts on the given day, or the current one when no past period starts then. */
export function toShownDays(period: BudgetPeriod, start: string | null, today: string): PeriodDays {
  if (isApiDay(start) && start <= today) {
    const days = periodAround(period, start);
    if (days.periodStart === start) {
      return days;
    }
  }
  return periodAround(period, today);
}

/** The first and last moment of a period, the way record dates are stored. */
export const toRecordRange = ({ periodStart, periodEnd }: PeriodDays) => ({
  startDate: `${periodStart}T00:00:00Z`,
  endDate: `${periodEnd}T23:59:59Z`,
});

const formatDays = (start: Date, end: Date, monthPattern: string, today: Date, language: string): string => {
  const locale = dateLocale(language);
  const yearPattern = end.getFullYear() === today.getFullYear() ? '' : ' yyyy';
  const lastDay = format(end, `d ${monthPattern}${yearPattern}`, { locale });
  return start.getMonth() === end.getMonth()
    ? `${format(start, 'd')}–${lastDay}`
    : `${format(start, `d ${monthPattern}`, { locale })} – ${lastDay}`;
};

/** Writes the days of a period, e.g. "1–31 December" or "28 December – 3 January 2027"; a year is written as "2026". */
export function formatPeriodDates(period: BudgetPeriod, { periodStart, periodEnd }: PeriodDays, today: string, language: string): string {
  return period === BudgetPeriod.YEARLY
    ? periodStart.slice(0, 4)
    : formatDays(fromApiDay(periodStart), fromApiDay(periodEnd), 'MMMM', fromApiDay(today), language);
}

/** Names a period in a few characters, e.g. "December", "21–27 Dec" or "2026". */
export function formatPeriodName(period: BudgetPeriod, { periodStart, periodEnd }: PeriodDays, today: string, language: string): string {
  const start = fromApiDay(periodStart);
  switch (period) {
    case BudgetPeriod.WEEKLY:
      return formatDays(start, fromApiDay(periodEnd), 'MMM', fromApiDay(today), language);
    case BudgetPeriod.MONTHLY:
      return format(start, periodStart.slice(0, 4) === today.slice(0, 4) ? 'LLLL' : 'LLLL yyyy', { locale: dateLocale(language) });
    case BudgetPeriod.YEARLY:
      return periodStart.slice(0, 4);
  }
}

const isSamePeriod = (a: PeriodDays, b: PeriodDays): boolean => a.periodStart === b.periodStart && a.periodEnd === b.periodEnd;

/** Writes any range of days, e.g. "5 December", "5–20 December" or "5 December 2025 – 4 January 2026"; a whole week, month or year goes by its name. */
export function formatDayRange(days: PeriodDays, today: string, language: string): string {
  const named = Object.values(BudgetPeriod).find((period) => isSamePeriod(periodAround(period, days.periodStart), days));
  if (named) {
    return formatPeriodName(named, days, today, language);
  }
  const start = fromApiDay(days.periodStart);
  const end = fromApiDay(days.periodEnd);
  const locale = dateLocale(language);
  if (start.getFullYear() !== end.getFullYear()) {
    return `${format(start, 'd MMMM yyyy', { locale })} – ${format(end, 'd MMMM yyyy', { locale })}`;
  }
  if (days.periodStart === days.periodEnd) {
    return format(end, end.getFullYear() === fromApiDay(today).getFullYear() ? 'd MMMM' : 'd MMMM yyyy', { locale });
  }
  return formatDays(start, end, 'MMMM', fromApiDay(today), language);
}
