import { useEffect, useRef } from 'react';
import { Box, ButtonBase } from '@mui/material';
import { useTranslation } from 'react-i18next';
import BudgetStatusLabel from '../../../components/budget-status-label/BudgetStatusLabel';
import BudgetTile from '../../../components/budget-tile/BudgetTile';
import { BudgetStatus } from '../../../enums/BudgetStatus';
import { useToday } from '../../../hooks/useToday';
import type { BudgetDetails } from '../../../types/budgets';
import { formatRoundedAmount } from '../../../utils/budgets';
import { formatPeriodName } from '../../../utils/periods';

interface BudgetHistoryProps {
  budget: BudgetDetails;
  selectedStart: string;
  onSelect: (periodStart: string) => void;
}

/** One tile per period, newest first; a tap shows that period on the page. */
const BudgetHistory = ({ budget, selectedStart, onSelect }: BudgetHistoryProps) => {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const listRef = useRef<HTMLDivElement>(null);
  const money = (amount: number) => formatRoundedAmount(amount, budget.currency);

  useEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (list && selected) {
      list.scrollLeft = selected.offsetLeft - (list.clientWidth - selected.offsetWidth) / 2;
    }
  }, []);

  return (
    <Box className="history" ref={listRef}>
      {budget.history.map((period) => (
        <ButtonBase
          key={period.periodStart}
          className="history-item"
          aria-pressed={period.periodStart === selectedStart}
          onClick={() => onSelect(period.periodStart)}
        >
          <span>{formatPeriodName(budget.period, period, today, i18n.language)}</span>
          <BudgetTile period={period} />
          <span className={`history-amount ${period.status === BudgetStatus.OVER ? 'over' : ''}`}>
            {money(period.left)}
          </span>
          <span className="history-limit">{t('BUDGET_OF_LIMIT', { amount: money(period.limit) })}</span>
          <BudgetStatusLabel status={period.status} />
        </ButtonBase>
      ))}
    </Box>
  );
};

export default BudgetHistory;
