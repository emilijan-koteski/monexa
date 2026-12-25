import './budget-details-page.scss';
import { useEffect, useRef, useState } from 'react';
import { Box, Button, CircularProgress, Container, IconButton, Paper, Typography, useMediaQuery } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faEdit, faTrash } from '@fortawesome/free-solid-svg-icons';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { isInvalidRequestError, isUnavailableError } from '../../../api/requestError';
import BudgetBreakdown from '../../../components/budget-breakdown/BudgetBreakdown';
import BudgetChart from '../../../components/budget-chart/BudgetChart';
import BudgetDialog from '../../../components/budget-dialog/BudgetDialog';
import ConfirmationDialog from '../../../components/confirmation-dialog/ConfirmationDialog';
import EmptyState from '../../../components/empty-state/EmptyState';
import HelpHint from '../../../components/help-hint/HelpHint';
import LoadError from '../../../components/load-error/LoadError';
import { BudgetPeriod } from '../../../enums/BudgetPeriod';
import { useAppNavigation } from '../../../navigation/useAppNavigation';
import { useBudget, useBudgets, useDeleteBudget } from '../../../services/budgetService';
import { useCategories } from '../../../services/categoryService';
import { categoryRecordsPath, getBudgetTitle } from '../../../utils/budgets';
import { isApiDay } from '../../../utils/date';
import { combineLoads } from '../../../utils/queryLoads';
import BudgetHistory from './BudgetHistory';
import BudgetOverview from './BudgetOverview';

const BUDGETS_PATH = '/budgets';

const BudgetDetailsPage = () => {
  const { t } = useTranslation();
  const { goBack, goBackTo } = useAppNavigation();
  const { budgetId } = useParams<{ budgetId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const id = Number(budgetId);
  const periodParam = searchParams.get('period');
  const selectedStart = isApiDay(periodParam) ? periodParam : undefined;

  const budgetQuery = useBudget(id, selectedStart);
  const categoriesQuery = useCategories();
  const load = combineLoads(budgetQuery, categoriesQuery);
  const { data: budget, isPlaceholderData } = budgetQuery;
  const { data: categories } = categoriesQuery;
  const { data: budgets = [] } = useBudgets();
  const deleteMutation = useDeleteBudget();

  const budgetIsMissing = !Number.isSafeInteger(id) || id <= 0 || isUnavailableError(budgetQuery.error);
  const periodIsGone = selectedStart !== undefined && isInvalidRequestError(budgetQuery.error);

  useEffect(() => {
    if (periodIsGone) {
      setSearchParams({}, { replace: true });
    }
  }, [periodIsGone, setSearchParams]);

  const showPeriod = (periodStart: string) => {
    setSearchParams(periodStart === budget?.current.periodStart ? {} : { period: periodStart }, { replace: true });
    headerRef.current?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const handleDeleteConfirm = async () => {
    try {
      await deleteMutation.mutateAsync(id);
    } catch (error) {
      if (!isUnavailableError(error)) {
        toast.error(t('BUDGET_DELETE_ERROR'));
        return;
      }
    }
    toast.success(t('BUDGET_DELETED'));
    setDeleteDialogOpen(false);
    goBackTo(BUDGETS_PATH);
  };

  const backButton = (
    <IconButton color="primary" onClick={() => goBack(BUDGETS_PATH)} className="back-button" aria-label={t('BACK')}>
      <FontAwesomeIcon icon={faArrowLeft} />
    </IconButton>
  );

  if (budgetIsMissing) {
    return (
      <Container maxWidth="md" id="budget-details-page">
        <EmptyState
          title={t('BUDGET_NOT_FOUND')}
          titleComponent="h1"
          actions={<Button variant="outlined" onClick={() => goBackTo(BUDGETS_PATH)}>{t('BUDGET_GO_TO_BUDGETS')}</Button>}
        />
      </Container>
    );
  }

  if (!budget || !categories) {
    return (
      <Container maxWidth="md" id="budget-details-page">
        <Box className="page-header">
          {backButton}
          <Typography variant="h5" component="h1" color="text.primary" fontWeight="600" className="page-title">
            {t('BUDGETS')}
          </Typography>
        </Box>
        {load.failed && !periodIsGone ? (
          <LoadError onRetry={load.retry} />
        ) : (
          <Box className="loading-container">
            <CircularProgress />
          </Box>
        )}
      </Container>
    );
  }

  const { selected, history, period, currency } = budget;
  const isSingleCategory = budget.categoryIds.length === 1;

  return (
    <>
      <Container maxWidth="md" id="budget-details-page" className={isPlaceholderData ? 'updating' : undefined} aria-busy={isPlaceholderData}>
        <Box className="page-header" ref={headerRef}>
          {backButton}
          <Typography variant="h5" component="h1" color="text.primary" fontWeight="600" className="page-title">
            {getBudgetTitle(budget, categories, t)}
          </Typography>
          <Box className="action-buttons">
            <IconButton color="secondary" size="large" onClick={() => setEditDialogOpen(true)} aria-label={t('BUDGET_EDIT')}>
              <FontAwesomeIcon icon={faEdit} fontSize="medium" />
            </IconButton>
            <IconButton color="error" size="large" onClick={() => setDeleteDialogOpen(true)} aria-label={t('BUDGET_DELETE')}>
              <FontAwesomeIcon icon={faTrash} fontSize="medium" />
            </IconButton>
          </Box>
        </Box>

        <BudgetOverview budget={budget} />

        <Paper component="section" className="panel">
          <Box className="panel-head">
            <Typography variant="subtitle1" component="h2" fontWeight={600}>
              {t(period === BudgetPeriod.YEARLY ? 'BUDGET_LEFT_EACH_MONTH' : 'BUDGET_LEFT_EACH_DAY')}
            </Typography>
            <Box className="legend">
              <span className="legend-left">{t('BUDGET_CHART_LEFT')}</span>
              <span className="legend-pace">{t('BUDGET_CHART_PACE')}</span>
            </Box>
          </Box>
          <BudgetChart budgetPeriod={period} period={selected} currency={currency} />
          {isSingleCategory && (
            <Button component={RouterLink} to={categoryRecordsPath(budget.categoryIds[0], selected)} className="records-link">
              {t('BUDGET_VIEW_RECORDS')}
            </Button>
          )}
        </Paper>

        {!isSingleCategory && selected.categories.length > 0 && (
          <Paper component="section" className="panel">
            <Typography variant="subtitle1" component="h2" fontWeight={600}>{t('BUDGET_BY_CATEGORY')}</Typography>
            <BudgetBreakdown period={selected} categories={categories} currency={currency} />
          </Paper>
        )}

        {history.length > 1 && (
          <Paper component="section" className="panel history-panel">
            <Box className="with-help">
              <Typography variant="subtitle1" component="h2" fontWeight={600}>{t('BUDGET_HISTORY')}</Typography>
              <HelpHint about={t('BUDGET_HISTORY')}>{t('BUDGET_HISTORY_HELP')}</HelpHint>
            </Box>
            <BudgetHistory budget={budget} selectedStart={selectedStart ?? budget.current.periodStart} onSelect={showPeriod} />
          </Paper>
        )}
      </Container>

      <BudgetDialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} budgets={budgets} budget={budget} />

      <ConfirmationDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteMutation.isPending}
        title="BUDGET_DELETE_TITLE"
        message="BUDGET_DELETE_MESSAGE"
        confirmText="DELETE"
        confirmColor="error"
      />
    </>
  );
};

export default BudgetDetailsPage;
