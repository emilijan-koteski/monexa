import { useCallback } from 'react';
import { Box, Button, CircularProgress, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { useToday } from '../../hooks/useToday';
import { categorySource } from '../../services/categoryStatisticsService';
import { usePeriodComparison } from '../../services/periodComparison';
import { usePaymentMethods } from '../../services/paymentMethodService';
import { useFilteredRecords, usePendingWants } from '../../services/recordService';
import { formatExactAmount } from '../../utils/budgets';
import { formatPeriodName, toRecordRange } from '../../utils/periods';
import { combineLoads } from '../../utils/queryLoads';
import { findExpenseCategory } from '../../utils/wants';
import EmptyState from '../empty-state/EmptyState';
import LoadError from '../load-error/LoadError';
import WantRow from './WantRow';
import type { WantsSelection } from './WantsDialog';

const SAVE_ERROR_TOAST = 'want-save-error';

interface WantsDialogContentProps extends WantsSelection {
  hintId: string;
  onClose: () => void;
}

/** Counts the marks as they are tapped, and takes their amount from the server, which converts every currency. */
function WantsDialogContent({ categoryId, categoryName, period, days, hintId, onClose }: WantsDialogContentProps) {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const recordsQuery = useFilteredRecords({ categoryId, ...toRecordRange(days), sortBy: 'date', sortOrder: 'desc' });
  const paymentMethodsQuery = usePaymentMethods();
  const comparisonQuery = usePeriodComparison(categorySource, period, days.periodStart);
  const load = combineLoads(recordsQuery, paymentMethodsQuery, comparisonQuery);
  const { data: records } = recordsQuery;
  const { data: paymentMethods } = paymentMethodsQuery;
  const statistics = comparisonQuery.data?.statistics;
  const category = statistics && findExpenseCategory(statistics, categoryId);

  const pendingWants = usePendingWants();
  const rows = records?.map((record) => ({ record, isWant: pendingWants.get(record.id) ?? record.isWant })) ?? [];
  const isAmountBehind = pendingWants.size > 0 || comparisonQuery.isFetching || comparisonQuery.isError;
  const hasNoExpenses = records?.length === 0 || (!!statistics && !category);
  const showSaveError = useCallback(() => toast.error(t('RECORD_SAVE_ERROR'), { toastId: SAVE_ERROR_TOAST }), [t]);

  return (
    <>
      <DialogTitle>{t('WANTS_LIST_TITLE', { name: categoryName, period: formatPeriodName(period, days, today, i18n.language) })}</DialogTitle>
      <Typography id={hintId} className="wants-hint">{t('WANTS_LIST_HINT')}</Typography>

      <DialogContent>
        {hasNoExpenses ? (
          <EmptyState title={t('FREQUENCY_EMPTY')} />
        ) : load.failed ? (
          <LoadError onRetry={load.retry} />
        ) : records && paymentMethods && category ? (
          <ul className="wants-list">
            {rows.map(({ record, isWant }) => (
              <WantRow
                key={record.id}
                record={record}
                isWant={isWant}
                paymentMethodName={paymentMethods.find(({ id }) => id === record.paymentMethodId)?.name}
                onSaveError={showSaveError}
              />
            ))}
          </ul>
        ) : (
          <Box className="loading-container">
            <CircularProgress />
          </Box>
        )}
      </DialogContent>

      <DialogActions className="wants-actions">
        <Typography className="wants-sum" aria-live="polite">
          {records && category && (
            <>
              <b>{t('WANTS_LIST_COUNT', { count: rows.filter(({ isWant }) => isWant).length, total: rows.length })}</b>
              {' · '}
              <span className={isAmountBehind ? 'updating' : ''}>{formatExactAmount(category.wantAmount, statistics.currency)}</span>
            </>
          )}
        </Typography>
        <Button variant="contained" onClick={onClose} className="done-button">{t('WANTS_LIST_DONE')}</Button>
      </DialogActions>
    </>
  );
}

export default WantsDialogContent;
