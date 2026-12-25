import './budget-strip.scss';
import { Box, Card, CardActionArea, LinearProgress, Typography } from '@mui/material';
import { format } from 'date-fns';
import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { BudgetPeriod } from '../../enums/BudgetPeriod';
import { BudgetStatus } from '../../enums/BudgetStatus';
import { useBudgets } from '../../services/budgetService';
import { formatRoundedAmount } from '../../utils/budgets';
import { fromApiDay } from '../../utils/date';
import { dateLocale } from '../../utils/groups';
import BudgetStatusLabel from '../budget-status-label/BudgetStatusLabel';

/** What is left of this month's budget for all expenses; nothing when there is no such budget. */
const BudgetStrip = () => {
  const { t, i18n } = useTranslation();
  const { data: budgets } = useBudgets();
  const budget = budgets?.find(({ allCategories, period }) => allCategories && period === BudgetPeriod.MONTHLY);

  if (!budget) {
    return null;
  }

  const { left, percentLeft, periodStart, status } = budget.current;
  const isOver = status === BudgetStatus.OVER;

  return (
    <Card className={`budget-strip ${status.toLowerCase()}`}>
      <CardActionArea component={RouterLink} to={`/budgets/${budget.id}`} className="budget-strip-action">
        <Box className="budget-strip-row">
          <Typography variant="body2" className="budget-strip-label">
            {t('BUDGET_OF_MONTH', { month: format(fromApiDay(periodStart), 'LLLL', { locale: dateLocale(i18n.language) }) })}
          </Typography>
          <BudgetStatusLabel status={status} />
          <Typography variant="body2" className="budget-strip-left">
            <b>{formatRoundedAmount(Math.abs(left), budget.currency)}</b> {t(isOver ? 'BUDGET_OVER' : 'BUDGET_LEFT')}
          </Typography>
        </Box>
        <LinearProgress variant="determinate" value={percentLeft} aria-label={t('BUDGET_PERCENT_LEFT', { percent: percentLeft })} />
      </CardActionArea>
    </Card>
  );
};

export default BudgetStrip;
