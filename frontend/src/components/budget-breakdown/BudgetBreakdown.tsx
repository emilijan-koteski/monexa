import './budget-breakdown.scss';
import type { CSSProperties } from 'react';
import { Box, List, ListItem, ListItemButton, Typography, useTheme } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { Link as RouterLink } from 'react-router';
import type { SelectedBudgetPeriod } from '../../types/budgets';
import type { Category } from '../../types/models';
import { formatExactAmount } from '../../utils/budgets';
import { categoryRecordsPath } from '../../utils/categoryFilters';

interface BudgetBreakdownProps {
  period: SelectedBudgetPeriod;
  categories: Category[];
  currency: string;
}

/** What each category spent in a period, with its share of the total; a row opens the records behind it. */
const BudgetBreakdown = ({ period, categories, currency }: BudgetBreakdownProps) => {
  const theme = useTheme();

  return (
    <List disablePadding className="budget-breakdown">
      {period.categories.map(({ categoryId, spent }) => {
        const category = categories.find(({ id }) => id === categoryId);
        const share = period.spent > 0 ? (spent / period.spent) * 100 : 0;
        const rowStyle = { '--category-color': category?.color ?? theme.palette.secondary.main, '--share': `${share}%` };

        return (
          <ListItem key={categoryId} disablePadding>
            <ListItemButton
              component={RouterLink}
              to={categoryRecordsPath(categoryId, period)}
              className="budget-breakdown-row"
              style={rowStyle as CSSProperties}
            >
              <Box className="budget-breakdown-line">
                <Box component="span" className="budget-breakdown-dot" />
                <Typography className="budget-breakdown-name">{category?.name}</Typography>
                <Typography className="budget-breakdown-amount">{formatExactAmount(spent, currency)}</Typography>
                <FontAwesomeIcon icon={faChevronRight} className="chevron-icon" />
              </Box>
              <Box component="span" className="budget-breakdown-bar" />
            </ListItemButton>
          </ListItem>
        );
      })}
    </List>
  );
};

export default BudgetBreakdown;
