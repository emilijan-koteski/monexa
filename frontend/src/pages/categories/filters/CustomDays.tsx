import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { isValid } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useDelayedCall } from '../../../hooks/useDelayedCall';
import type { PeriodDays } from '../../../types/periods';
import { fromApiDay, toApiDay } from '../../../utils/date';

const EARLIEST_YEAR = 1900;

interface PickedDates {
  from: Date | null;
  to: Date | null;
}

interface CustomDaysProps {
  days: PeriodDays;
  onChange: (days: PeriodDays) => void;
  onWrongDates: (areWrong: boolean) => void;
}

/** Ignores half-typed dates: the picker reports year 2 while 2026 is being typed, and an invalid date for 31 February. */
const toPickedDay = (date: Date | null): string | null =>
  date && isValid(date) && date.getFullYear() >= EARLIEST_YEAR ? toApiDay(date) : null;

const findMistake = (from: string | null, to: string | null): string | null => {
  if (!from || !to) return 'DATES_INCOMPLETE';
  return from > to ? 'DATES_REVERSED' : null;
};

/** Start and end date of a custom period. Only a pair that makes sense is passed on, so the last one stays in use until then. */
const CustomDays = ({ days, onChange, onWrongDates }: CustomDaysProps) => {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<PickedDates>({ from: fromApiDay(days.periodStart), to: fromApiDay(days.periodEnd) });
  const { schedule } = useDelayedCall();
  const mistake = findMistake(toPickedDay(picked.from), toPickedDay(picked.to));

  const pick = (changes: Partial<PickedDates>) => {
    const next = { ...picked, ...changes };
    const from = toPickedDay(next.from);
    const to = toPickedDay(next.to);
    setPicked(next);
    onWrongDates(findMistake(from, to) !== null);
    schedule(() => {
      if (from && to && from <= to) {
        onChange({ periodStart: from, periodEnd: to });
      }
    });
  };

  return (
    <Box className="custom-days">
      <DatePicker
        label={t('START_DATE')}
        value={picked.from}
        onChange={(from) => pick({ from })}
        slotProps={{ textField: { size: 'small', fullWidth: true } }}
      />
      <DatePicker
        label={t('END_DATE')}
        value={picked.to}
        onChange={(to) => pick({ to })}
        slotProps={{ textField: { size: 'small', fullWidth: true } }}
      />
      {mistake && <Typography variant="body2" color="error" role="alert" className="dates-mistake">{t(mistake)}</Typography>}
    </Box>
  );
};

export default CustomDays;
