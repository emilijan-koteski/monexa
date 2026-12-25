import './budget-tile.scss';
import type { CSSProperties } from 'react';
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { BudgetPeriodStatus } from '../../types/budgets';

interface BudgetTileProps {
  period: BudgetPeriodStatus;
  size?: 'medium' | 'large';
}

/** Jar that is filled up to the share of the budget that is left. */
const BudgetTile = ({ period, size = 'medium' }: BudgetTileProps) => {
  const { t } = useTranslation();
  const { percentLeft, status } = period;

  return (
    <Box
      className={`budget-tile ${size} ${status.toLowerCase()}`}
      role="img"
      aria-label={t('BUDGET_PERCENT_LEFT', { percent: percentLeft })}
      style={{ '--fill-level': `${percentLeft}%` } as CSSProperties}
    >
      <span className="budget-tile-lid" />
      <span className="budget-tile-jar">
        <span className="budget-tile-percent">{percentLeft}<small>%</small></span>
      </span>
    </Box>
  );
};

export default BudgetTile;
