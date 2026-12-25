import './period-toggle.scss';
import { useId } from 'react';
import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { BudgetPeriod } from '../../enums/BudgetPeriod';

interface PeriodToggleProps<Period extends BudgetPeriod> {
  options: readonly Period[];
  value: Period;
  onChange: (period: Period) => void;
  disabled?: boolean;
}

/** Choice of how often a budget or a challenge starts again. */
function PeriodToggle<Period extends BudgetPeriod>({ options, value, onChange, disabled }: PeriodToggleProps<Period>) {
  const { t } = useTranslation();
  const labelId = useId();

  return (
    <Box className="period-toggle">
      <Typography variant="body2" id={labelId} color="text.secondary">{t('REPEATS_EVERY')}</Typography>
      <ToggleButtonGroup
        exclusive
        fullWidth
        value={value}
        onChange={(_, chosen: Period | null) => chosen && onChange(chosen)}
        disabled={disabled}
        aria-labelledby={labelId}
      >
        {options.map((option) => <ToggleButton key={option} value={option}>{t(`REPEATS_EVERY_${option}`)}</ToggleButton>)}
      </ToggleButtonGroup>
    </Box>
  );
}

export default PeriodToggle;
