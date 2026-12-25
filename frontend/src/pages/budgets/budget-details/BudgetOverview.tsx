import { Box, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import BudgetStatusLabel from '../../../components/budget-status-label/BudgetStatusLabel';
import BudgetTile from '../../../components/budget-tile/BudgetTile';
import HelpHint from '../../../components/help-hint/HelpHint';
import { BudgetStatus } from '../../../enums/BudgetStatus';
import { useToday } from '../../../hooks/useToday';
import type { BudgetDetails } from '../../../types/budgets';
import { formatExactAmount } from '../../../utils/budgets';
import { formatPeriodDates } from '../../../utils/periods';

/** How the selected period stands and, for the current one, what can still be spent each day. */
const BudgetOverview = ({ budget }: { budget: BudgetDetails }) => {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const { selected, current, period } = budget;
  const { dailyAllowance, allowanceFromTomorrow, spentToday, daysLeft } = current;
  const isOver = selected.status === BudgetStatus.OVER;
  const isCurrent = selected.periodStart === current.periodStart;
  const daysLeftText = t('DAYS_LEFT', { count: daysLeft });
  const money = (amount: number) => formatExactAmount(amount, budget.currency);

  return (
    <>
      <Paper className="panel overview">
        <BudgetTile period={selected} size="large" />
        <Box className="overview-info">
          <Typography variant="body2" color="text.secondary">
            {t(period)} · {formatPeriodDates(period, selected, today, i18n.language)}
          </Typography>
          <Typography className={`overview-left ${isOver ? 'over' : ''}`}>
            {money(Math.abs(selected.left))} <span>{t(isOver ? 'BUDGET_OVER' : 'BUDGET_LEFT')}</span>
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('BUDGET_SPENT_OF', { spent: money(selected.spent), limit: money(selected.limit) })}
          </Typography>
          <BudgetStatusLabel status={selected.status} />
        </Box>
      </Paper>

      {isCurrent && (
        <Box className="day-figures">
          {dailyAllowance !== null && (
            <Paper className="panel day-figure">
              <Box className="with-help">
                <Typography variant="body2" color="text.secondary">{t('BUDGET_DAILY_ALLOWANCE')}</Typography>
                <HelpHint about={t('BUDGET_DAILY_ALLOWANCE')}>{t('BUDGET_DAILY_ALLOWANCE_HELP')}</HelpHint>
              </Box>
              <Typography className="day-amount">{money(dailyAllowance)}</Typography>
              <Typography variant="caption" color="text.secondary">
                {allowanceFromTomorrow ? t('BUDGET_FROM_TOMORROW') : daysLeftText}
              </Typography>
            </Paper>
          )}
          <Paper className="panel day-figure">
            <Box className="with-help">
              <Typography variant="body2" color="text.secondary">{t('BUDGET_SPENT_TODAY')}</Typography>
            </Box>
            <Typography className="day-amount">{money(spentToday)}</Typography>
            {(dailyAllowance === null || allowanceFromTomorrow) && (
              <Typography variant="caption" color="text.secondary">{daysLeftText}</Typography>
            )}
          </Paper>
        </Box>
      )}
    </>
  );
};

export default BudgetOverview;
