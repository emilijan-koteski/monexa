import './budget-card.scss';
import { Box, Card, CardActionArea, Typography, useTheme } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { BudgetStatus } from '../../enums/BudgetStatus';
import type { Budget } from '../../types/budgets';
import type { Category } from '../../types/models';
import { formatDailyAmount, formatRoundedAmount, getBudgetCategories, getBudgetTitle, stripeGradient } from '../../utils/budgets';
import BudgetStatusLabel from '../budget-status-label/BudgetStatusLabel';
import BudgetTile from '../budget-tile/BudgetTile';

interface BudgetCardProps {
  budget: Budget;
  categories: Category[];
}

const BudgetCard = ({ budget, categories }: BudgetCardProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { currency, current } = budget;
  const isOver = current.status === BudgetStatus.OVER;
  const colors = getBudgetCategories(budget, categories).map((category) => category.color ?? theme.palette.secondary.main);

  return (
    <Card className="budget-card">
      <CardActionArea component={RouterLink} to={`/budgets/${budget.id}`} className="budget-card-action">
        {colors.length > 0 && <Box className="budget-card-stripe" sx={{ background: stripeGradient(colors) }} />}
        <BudgetTile period={current} />
        <Box className="budget-card-info">
          <Box className="budget-card-head">
            <Typography variant="subtitle1" component="h3" fontWeight={600} className="budget-card-title">
              {getBudgetTitle(budget, categories, t)}
            </Typography>
            <FontAwesomeIcon icon={faChevronRight} className="chevron-icon" />
          </Box>
          <Typography className={`budget-card-left ${isOver ? 'over' : ''}`}>
            {formatRoundedAmount(Math.abs(current.left), currency)} <span>{t(isOver ? 'BUDGET_OVER' : 'BUDGET_LEFT')}</span>
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('BUDGET_OF_LIMIT', { amount: formatRoundedAmount(current.limit, currency) })} · {t('BUDGET_DAYS_LEFT', { count: current.daysLeft })}
          </Typography>
          <Box className="budget-card-foot">
            <BudgetStatusLabel status={current.status} />
            {current.dailyAllowance !== null && (
              <Typography variant="body2" color="text.secondary">
                {t(current.allowanceFromTomorrow ? 'BUDGET_PER_DAY_FROM_TOMORROW' : 'BUDGET_PER_DAY', {
                  amount: formatDailyAmount(current.dailyAllowance, currency),
                })}
              </Typography>
            )}
          </Box>
        </Box>
      </CardActionArea>
    </Card>
  );
};

export default BudgetCard;
