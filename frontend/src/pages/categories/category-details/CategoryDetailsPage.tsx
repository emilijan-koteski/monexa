import './category-details-page.scss';
import { useState, useMemo } from 'react';
import { useParams } from 'react-router';
import { useAppNavigation } from '../../../navigation/useAppNavigation';
import {
  Container,
  Box,
  Typography,
  IconButton,
  Paper,
  Stack,
  CircularProgress,
  ToggleButtonGroup,
  ToggleButton,
} from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowUp, faArrowDown, faCalendar, faDollarSign, faLocationDot } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { toast } from 'react-toastify';
import { CategoryType } from '../../../enums/CategoryType';
import { useCategoryFilters } from '../../../hooks/useCategoryFilters';
import { useToday } from '../../../hooks/useToday';
import { useCategoryStatistics } from '../../../services/categoryStatisticsService';
import { useFilteredRecords, useUpdateRecord, useDeleteRecord } from '../../../services/recordService';
import { useCategory } from '../../../services/categoryService';
import { isManagedRecord } from '../../../services/groupService';
import { usePlaceStatistics } from '../../../services/placeService';
import { formatFilterPeriod, toStatisticsFilter } from '../../../utils/categoryFilters';
import { formatCurrencyAmount, formatRecordAmount } from '../../../utils/currency';
import { fromApiDateTime, fromApiDay, toApiDateTime, toApiDay } from '../../../utils/date';
import { dateLocale } from '../../../utils/groups';
import { groupByPlace } from '../../../utils/places';
import { combineLoads } from '../../../utils/queryLoads';
import RecordItem from '../../../components/record-item/RecordItem';
import RecordDialog, { type RecordFormData } from '../../../components/record-dialog/RecordDialog';
import ConfirmationDialog from '../../../components/confirmation-dialog/ConfirmationDialog';
import LoadError from '../../../components/load-error/LoadError';
import EmptyState from '../../../components/empty-state/EmptyState';
import type { FinancialRecord } from '../../../types/models';

type SortBy = 'date' | 'amount' | 'place';
type SortOrder = 'asc' | 'desc';

interface RecordSection {
  key: string;
  title?: string;
  summary?: string;
  records: FinancialRecord[];
}

const CategoryDetailsPage = () => {
  const { t, i18n } = useTranslation();
  const { goBack } = useAppNavigation();
  const { categoryId } = useParams<{ categoryId: string }>();
  const id = Number(categoryId) || 0;
  const today = useToday();

  const [sortBy, setSortBy] = useState<SortBy>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<FinancialRecord | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<FinancialRecord | null>(null);

  const { filters, paymentMethodsQuery, isReady } = useCategoryFilters();
  const recordFilter = toStatisticsFilter(filters);
  const isByPlace = sortBy === 'place';
  const recordOrder = isByPlace ? { sortBy: 'date', sortOrder: 'desc' } as const : { sortBy, sortOrder };
  const recordsQuery = useFilteredRecords({ categoryId: isReady ? id : undefined, ...recordFilter, ...recordOrder });
  const placesQuery = usePlaceStatistics({ categoryId: id, ...recordFilter }, isReady && isByPlace);
  const statisticsQuery = useCategoryStatistics(recordFilter, isReady);
  const categoryQuery = useCategory(id);
  const load = combineLoads(recordsQuery, statisticsQuery, paymentMethodsQuery, categoryQuery, ...(isByPlace ? [placesQuery] : []));
  const { data: records, isLoading: recordsLoading } = recordsQuery;
  const { data: paymentMethods } = paymentMethodsQuery;
  const { data: category, isLoading: categoryLoading } = categoryQuery;
  const { data: placeStatistics, isLoading: placesLoading } = placesQuery;
  const totals = statisticsQuery.data?.categories.find((entry) => entry.categoryId === id);

  const updateRecordMutation = useUpdateRecord();
  const deleteRecordMutation = useDeleteRecord();

  const sections = useMemo((): RecordSection[] => {
    if (!records) return [];
    if (sortBy === 'amount') return [{ key: sortBy, records }];

    if (sortBy === 'place') {
      return placeStatistics
        ? groupByPlace(records, placeStatistics, sortOrder === 'asc').map(({ place, totalAmount, records: atPlace }) => ({
          key: place ?? '',
          title: place ?? t('NO_PLACE'),
          summary: [
            t('RECORD_COUNT', { count: atPlace.length }),
            totalAmount !== undefined && formatCurrencyAmount(totalAmount, placeStatistics.currency),
          ].filter(Boolean).join(' · '),
          records: atPlace,
        }))
        : [];
    }

    const days = new Map<string, FinancialRecord[]>();
    records.forEach((record) => {
      const day = toApiDay(fromApiDateTime(record.date));
      days.set(day, [...(days.get(day) ?? []), record]);
    });
    return [...days].map(([day, onDay]) => ({
      key: day,
      title: format(fromApiDay(day), 'EEEE, d MMMM yyyy', { locale: dateLocale(i18n.language) }),
      records: onDay,
    }));
  }, [records, placeStatistics, sortBy, sortOrder, i18n.language, t]);

  const handleBack = () => {
    goBack(`/categories${window.location.search}`);
  };

  const getPaymentMethodName = (paymentMethodId: number) => {
    return paymentMethods?.find((pm) => pm.id === paymentMethodId)?.name;
  };

  const activeFilters = [
    formatFilterPeriod(filters, today, i18n.language, t),
    filters.paymentMethodIds.map(getPaymentMethodName).join(', '),
    filters.place,
    filters.search && t('QUOTED', { text: filters.search }),
  ].filter(Boolean).join(' · ');

  const handleSortByChange = (_: React.MouseEvent<HTMLElement>, newSortBy: SortBy | null) => {
    if (newSortBy) {
      setSortBy(newSortBy);
    }
  };

  const handleSortOrderToggle = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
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
    if (!selectedRecord) return;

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

      await updateRecordMutation.mutateAsync({
        id: selectedRecord.id,
        data: payload,
      });
      toast.success(t('RECORD_UPDATED_SUCCESS'));
      handleDialogClose();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('RECORD_SAVE_ERROR');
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
      const errorMessage = error instanceof Error ? error.message : t('RECORD_DELETE_ERROR');
      toast.error(errorMessage);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setRecordToDelete(null);
  };

  const isLoading = !isReady || recordsLoading || placesLoading || categoryLoading;
  const isAnyMutationLoading = updateRecordMutation.isPending || deleteRecordMutation.isPending;

  return (
    <>
      <Container maxWidth="md" id="category-details-page">
        <Box className="page-header">
          <IconButton color="primary" onClick={handleBack} className="back-button" aria-label={t('BACK')}>
            <FontAwesomeIcon icon={faArrowLeft} />
          </IconButton>
          <Typography variant="h5" component="h1" color="text.primary" fontWeight="600" className="page-title">
            {category?.name || t('CATEGORY_DETAILS')}
          </Typography>
        </Box>

        <Paper className="records-total">
          {totals && statisticsQuery.data && (
            <Typography component="span" className="total-amount" data-type={totals.categoryType}>
              {formatRecordAmount(totals.totalAmount, statisticsQuery.data.currency, totals.categoryType === CategoryType.EXPENSE)}
            </Typography>
          )}
          <Typography component="span" className="total-scope">
            {[totals && t('RECORD_COUNT', { count: totals.recordCount }), activeFilters].filter(Boolean).join(' · ')}
          </Typography>
        </Paper>

        <Box className="sort-controls">
          <ToggleButtonGroup
            value={sortBy}
            exclusive
            onChange={handleSortByChange}
            size="small"
            className="sort-by-group"
          >
            <ToggleButton value="date" aria-label={t('DATE')}>
              <FontAwesomeIcon icon={faCalendar} />
              <span className="toggle-label">{t('DATE')}</span>
            </ToggleButton>
            <ToggleButton value="amount" aria-label={t('AMOUNT')}>
              <FontAwesomeIcon icon={faDollarSign} />
              <span className="toggle-label">{t('AMOUNT')}</span>
            </ToggleButton>
            <ToggleButton value="place" aria-label={t('PLACE')}>
              <FontAwesomeIcon icon={faLocationDot} />
              <span className="toggle-label">{t('PLACE')}</span>
            </ToggleButton>
          </ToggleButtonGroup>

          <IconButton
            onClick={handleSortOrderToggle}
            aria-label={t(sortOrder === 'asc' ? 'SORT_DESCENDING' : 'SORT_ASCENDING')}
            className="sort-order-button"
            color="primary"
          >
            <FontAwesomeIcon icon={sortOrder === 'asc' ? faArrowUp : faArrowDown} />
          </IconButton>
        </Box>

        <Box className="records-content">
          {load.failed ? (
            <LoadError onRetry={load.retry} />
          ) : isLoading ? (
            <Box className="loading-container">
              <CircularProgress />
            </Box>
          ) : records && records.length > 0 ? (
            <Stack gap={2}>
              {sections.map(({ key, title, summary, records: inSection }) => (
                <Box key={key} className="record-section">
                  {title && (
                    <Box className="section-header">
                      <Typography variant={isByPlace ? 'subtitle1' : 'overline'} component="h2" className="section-title">{title}</Typography>
                      {summary && <span className="section-summary">{summary}</span>}
                    </Box>
                  )}
                  <Stack gap={{ xs: 1, sm: 1.5 }}>
                    {inSection.map((record) => (
                      <RecordItem
                        key={record.id}
                        record={record}
                        categoryName={category?.name}
                        categoryColor={category?.color}
                        categoryType={category?.type}
                        paymentMethodName={getPaymentMethodName(record.paymentMethodId)}
                        onEdit={handleEditRecord}
                        onDelete={handleDeleteClick}
                      />
                    ))}
                  </Stack>
                </Box>
              ))}
            </Stack>
          ) : (
            <EmptyState title={t('NO_RECORDS_FOUND')} message={t('NO_RECORDS_FOR_CATEGORY')} />
          )}
        </Box>
      </Container>

      <RecordDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        onSubmit={handleDialogSubmit}
        record={selectedRecord}
        isLoading={isAnyMutationLoading}
      />

      <ConfirmationDialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteRecordMutation.isPending}
        title="DELETE_CONFIRMATION_TITLE"
        message={recordToDelete && isManagedRecord(recordToDelete) ? 'GROUP_SYNCED_RECORD_DELETE_MESSAGE' : 'DELETE_CONFIRMATION_MESSAGE'}
        confirmText="DELETE"
        confirmColor="error"
      />
    </>
  );
};

export default CategoryDetailsPage;
