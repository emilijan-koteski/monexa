import './budgets-page.scss';
import { useState } from 'react';
import { Box, Button, CircularProgress, Container, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import BudgetCard from '../../components/budget-card/BudgetCard';
import BudgetDialog from '../../components/budget-dialog/BudgetDialog';
import EmptyState from '../../components/empty-state/EmptyState';
import LoadError from '../../components/load-error/LoadError';
import { BudgetPeriod } from '../../enums/BudgetPeriod';
import { useBudgets } from '../../services/budgetService';
import { useCategories } from '../../services/categoryService';
import { combineLoads } from '../../utils/queryLoads';

const PERIOD_ORDER = [BudgetPeriod.MONTHLY, BudgetPeriod.WEEKLY, BudgetPeriod.YEARLY];

const BudgetsPage = () => {
  const { t } = useTranslation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const budgetsQuery = useBudgets();
  const categoriesQuery = useCategories();
  const load = combineLoads(budgetsQuery, categoriesQuery);
  const { data: budgets } = budgetsQuery;
  const { data: categories } = categoriesQuery;

  const groups = PERIOD_ORDER
    .map((period) => ({ period, items: budgets?.filter((budget) => budget.period === period) ?? [] }))
    .filter(({ items }) => items.length > 0);

  return (
    <>
      <Container maxWidth="md" id="budgets-page">
        <Box className="page-header">
          <Typography variant="h5" component="h1" color="text.primary" fontWeight="600" className="page-title">
            {t('BUDGETS')}
          </Typography>
          <Button
            variant="contained"
            color="primary"
            onClick={() => setDialogOpen(true)}
            className="add-button"
            startIcon={<FontAwesomeIcon icon={faPlus} />}
          >
            {t('NEW')}
          </Button>
        </Box>

        {load.failed ? (
          <LoadError onRetry={load.retry} />
        ) : !budgets || !categories ? (
          <Box className="loading-container">
            <CircularProgress />
          </Box>
        ) : groups.length > 0 ? (
          groups.map(({ period, items }) => (
            <Box key={period} component="section" className="budget-group">
              <Typography variant="overline" component="h2" color="text.secondary">{t(period)}</Typography>
              <Box className="budget-grid">
                {items.map((budget) => (
                  <Box key={budget.id} className={budget.allCategories ? 'full-width' : undefined}>
                    <BudgetCard budget={budget} categories={categories} />
                  </Box>
                ))}
              </Box>
            </Box>
          ))
        ) : (
          <EmptyState
            title={t('BUDGETS_EMPTY_TITLE')}
            titleComponent="h2"
            message={t('BUDGETS_EMPTY_MESSAGE')}
            actions={<Button variant="contained" onClick={() => setDialogOpen(true)}>{t('BUDGET_NEW')}</Button>}
          />
        )}
      </Container>

      <BudgetDialog open={dialogOpen} onClose={() => setDialogOpen(false)} budgets={budgets ?? []} />
    </>
  );
};

export default BudgetsPage;
