import './period-stepper.scss';
import { Box, IconButton, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import type { BudgetPeriod } from '../../enums/BudgetPeriod';
import { useToday } from '../../hooks/useToday';
import type { PeriodDays } from '../../types/periods';
import { formatPeriodName, periodAround, shiftPeriod } from '../../utils/periods';

interface PeriodStepperProps {
  period: BudgetPeriod;
  days: PeriodDays;
  onChange: (days: PeriodDays) => void;
}

/** Name of a week, month or year with arrows to the one before and after it, up to the current one. */
const PeriodStepper = ({ period, days, onChange }: PeriodStepperProps) => {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const isCurrent = days.periodStart === periodAround(period, today).periodStart;

  const step = (steps: number) => onChange(shiftPeriod(period, days.periodStart, steps));

  return (
    <Box className="period-stepper">
      <IconButton size="small" onClick={() => step(-1)} aria-label={t('PREVIOUS_PERIOD')}>
        <FontAwesomeIcon icon={faChevronLeft} />
      </IconButton>
      <Typography component="span" className="period-name" aria-live="polite">
        {formatPeriodName(period, days, today, i18n.language)}
      </Typography>
      <IconButton size="small" onClick={() => step(1)} disabled={isCurrent} aria-label={t('NEXT_PERIOD')}>
        <FontAwesomeIcon icon={faChevronRight} />
      </IconButton>
    </Box>
  );
};

export default PeriodStepper;
