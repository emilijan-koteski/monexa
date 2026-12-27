import './home-page.scss';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import {
  Box,
  Fab,
  CircularProgress,
  Container,
  Stack,
} from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { toast } from 'react-toastify';
import { startOfDay, endOfDay } from 'date-fns';
import BudgetStrip from '../../components/budget-strip/BudgetStrip';
import CreatorCredit from '../../components/creator-credit/CreatorCredit';
import DateSelector from '../../components/date-selector/DateSelector';
import SummaryCard from '../../components/summary-card/SummaryCard';
import RecordItem from '../../components/record-item/RecordItem';
import RecordDialog, {
  type RecordFormData,
} from '../../components/record-dialog/RecordDialog';
import ConfirmationDialog from '../../components/confirmation-dialog/ConfirmationDialog';
import LoadError from '../../components/load-error/LoadError';
import EmptyState from '../../components/empty-state/EmptyState';
import {
  useRecords,
  useRecordSummary,
  useCreateRecord,
  useUpdateRecord,
  useDeleteRecord,
} from '../../services/recordService';
import { useCategories } from '../../services/categoryService';
import { usePaymentMethods } from '../../services/paymentMethodService';
import { isManagedRecord } from '../../services/groupService';
import { useToday } from '../../hooks/useToday';
import { atCurrentTime, fromApiDay, isApiDay, toApiDateTime, toApiDay } from '../../utils/date';
import { combineLoads } from '../../utils/queryLoads';
import type { FinancialRecord } from '../../types/models';

function HomePage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const today = useToday();
  const dayParam = searchParams.get('date');
  const selectedDay = isApiDay(dayParam) ? dayParam : today;
  const isCurrentMonth = selectedDay.slice(0, 7) === today.slice(0, 7);
  const selectedDate = useMemo(() => fromApiDay(selectedDay), [selectedDay]);

  const [newRecordDate, setNewRecordDate] = useState(() => new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<FinancialRecord | null>(
    null
  );
  const [recordToDelete, setRecordToDelete] = useState<FinancialRecord | null>(
    null
  );

  const startDate = toApiDateTime(startOfDay(selectedDate));
  const endDate = toApiDateTime(endOfDay(selectedDate));

  const recordsQuery = useRecords(startDate, endDate);
  const categoriesQuery = useCategories();
  const paymentMethodsQuery = usePaymentMethods();
  const summaryQuery = useRecordSummary(startDate, endDate);
  const recordsLoad = combineLoads(recordsQuery, categoriesQuery, paymentMethodsQuery);
  const { data: records, isLoading: recordsLoading } = recordsQuery;
  const { data: categories } = categoriesQuery;
  const { data: paymentMethods } = paymentMethodsQuery;
  const { data: summary, isLoading: summaryLoading } = summaryQuery;
  const createRecordMutation = useCreateRecord();
  const updateRecordMutation = useUpdateRecord();
  const deleteRecordMutation = useDeleteRecord();

  const handleDateChange = (date: Date | null) => {
    if (date) {
      const day = toApiDay(date);
      setSearchParams(day === today ? {} : { date: day }, { replace: true });
    }
  };

  const handleNewRecord = () => {
    setSelectedRecord(null);
    setNewRecordDate(atCurrentTime(selectedDate));
    setDialogOpen(true);
  };

  const handleEditRecord = (record: FinancialRecord) => {
    setSelectedRecord(record);
    setDialogOpen(true);
  };

  const handleDeleteClick = (record: FinancialRecord) => {
    setRecordToDelete(record);
    setDeleteDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
  };

  const handleDialogSubmit = async (data: RecordFormData) => {
    try {
      const payload = {
        categoryId: data.categoryId,
        paymentMethodId: data.paymentMethodId,
        amount: data.amount,
        currency: data.currency,
        description: data.description,
        place: data.place,
        date: toApiDateTime(data.date),
        isWant: data.isWant,
      };

      if (selectedRecord) {
        await updateRecordMutation.mutateAsync({
          id: selectedRecord.id,
          data: payload,
        });
        toast.success(t('RECORD_UPDATED_SUCCESS'));
      } else {
        await createRecordMutation.mutateAsync(payload);
        toast.success(t('RECORD_CREATED_SUCCESS'));
      }

      handleDialogClose();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : t('RECORD_SAVE_ERROR');
      toast.error(errorMessage);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!recordToDelete) return;

    try {
      await deleteRecordMutation.mutateAsync(recordToDelete.id);
      toast.success(t('RECORD_DELETED_SUCCESS'));
      setDeleteDialogOpen(false);
      setRecordToDelete(null);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : t('RECORD_DELETE_ERROR');
      toast.error(errorMessage);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setRecordToDelete(null);
  };

  const getCategoryDetails = (categoryId: number) => {
    const category = categories?.find((c) => c.id === categoryId);
    return {
      name: category?.name,
      color: category?.color,
      type: category?.type,
    };
  };

  const getPaymentMethodName = (paymentMethodId: number) => {
    return paymentMethods?.find((pm) => pm.id === paymentMethodId)?.name;
  };

  const isAnyMutationLoading =
    createRecordMutation.isPending ||
    updateRecordMutation.isPending ||
    deleteRecordMutation.isPending;

  return (
    <>
      <Container maxWidth='md' id='home-page'>
        <h1 className='page-title'>{t('HOME')}</h1>
        <DateSelector
          selectedDate={selectedDate}
          onChange={handleDateChange}
        />

        {summary && summary.amount !== 0 && (
          <SummaryCard summary={summary} isLoading={summaryLoading} />
        )}

        {summaryQuery.isLoadingError && !recordsLoad.failed && (
          <LoadError onRetry={summaryQuery.refetch} />
        )}

        {isCurrentMonth && <BudgetStrip />}

        <Box className='records-section'>
          {recordsLoading ? (
            <Box className='loading-container'>
              <CircularProgress />
            </Box>
          ) : recordsLoad.failed ? (
            <LoadError
              onRetry={() => combineLoads(recordsQuery, categoriesQuery, paymentMethodsQuery, summaryQuery).retry()}
            />
          ) : records && records.length > 0 ? (
            <Stack gap={{ xs: 1, sm: 1.5 }}>
              {records.map((record) => {
                const categoryDetails = getCategoryDetails(record.categoryId);
                return (
                  <RecordItem
                    key={record.id}
                    record={record}
                    categoryName={categoryDetails.name}
                    categoryColor={categoryDetails.color}
                    categoryType={categoryDetails.type}
                    paymentMethodName={getPaymentMethodName(record.paymentMethodId)}
                    onEdit={handleEditRecord}
                    onDelete={handleDeleteClick}
                  />
                );
              })}
            </Stack>
          ) : (
            <EmptyState title={t('NO_RECORDS_TITLE')} message={t('NO_RECORDS_MESSAGE')} />
          )}
        </Box>

        <CreatorCredit />

        <Fab
          color='primary'
          className='add-record-fab'
          onClick={handleNewRecord}
          aria-label={t('NEW_RECORD')}
        >
          <FontAwesomeIcon icon={faPlus} />
        </Fab>
      </Container>

      <RecordDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        onSubmit={handleDialogSubmit}
        record={selectedRecord}
        isLoading={isAnyMutationLoading}
        defaultDate={newRecordDate}
      />

      <ConfirmationDialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteRecordMutation.isPending}
        title='DELETE_CONFIRMATION_TITLE'
        message={recordToDelete && isManagedRecord(recordToDelete) ? 'GROUP_SYNCED_RECORD_DELETE_MESSAGE' : 'DELETE_CONFIRMATION_MESSAGE'}
        confirmText='DELETE'
        confirmColor='error'
      />
    </>
  );
}

export default HomePage;
