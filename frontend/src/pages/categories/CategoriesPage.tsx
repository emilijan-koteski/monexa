import './categories-page.scss';
import { useMemo, useRef, useState } from 'react';
import { Box, CircularProgress, Container, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import LoadError from '../../components/load-error/LoadError';
import PeriodStepper from '../../components/period-stepper/PeriodStepper';
import { FilterPeriod } from '../../enums/FilterPeriod';
import { useCategoryFilters, type ChangeFilters } from '../../hooks/useCategoryFilters';
import { useCategoryStatistics } from '../../services/categoryStatisticsService';
import { usePlaces } from '../../services/placeService';
import { includeCategories, isCalendarPeriod, toStatisticsFilter } from '../../utils/categoryFilters';
import { getExcluded, toSections } from '../../utils/categoryView';
import { combineLoads, describeKeptData } from '../../utils/queryLoads';
import CategoryBreakdown from './breakdown/CategoryBreakdown';
import CategoryFilterPanel from './filters/CategoryFilterPanel';
import CategoryList from './overview/CategoryList';
import CategorySummary from './overview/CategorySummary';
import FilteredViewBar from './overview/FilteredViewBar';
import NothingFound from './overview/NothingFound';

const CategoriesPage = () => {
  const { t } = useTranslation();
  const { filters, changeFilters, paymentMethodsQuery, isReady } = useCategoryFilters();
  const [hasWrongDates, setHasWrongDates] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const statisticsQuery = useCategoryStatistics(toStatisticsFilter(filters), isReady);
  const load = combineLoads(statisticsQuery, paymentMethodsQuery, usePlaces());
  const { data: statistics } = statisticsQuery;
  const { isOffline, isUpdating } = describeKeptData(statisticsQuery);

  const { view, period, days, search, place, paymentMethodIds, excludedIds } = filters;
  const isOutdated = isUpdating || (hasWrongDates && period === FilterPeriod.CUSTOM);
  const paymentMethods = paymentMethodsQuery.data ?? [];
  const sections = useMemo(() => toSections(statistics?.categories ?? [], view, excludedIds), [statistics, view, excludedIds]);
  const excluded = getExcluded(sections);
  const isEmpty = sections.every(({ categories }) => categories.length === 0);

  const changeFromResults: ChangeFilters = (change) => {
    changeFilters(change);
    resultsRef.current?.focus({ preventScroll: true });
  };

  const filteredView = (
    <FilteredViewBar filters={filters} excluded={excluded} paymentMethods={paymentMethods} onChange={changeFromResults} />
  );

  return (
    <Container maxWidth="md" id="categories-page">
      <Box className="page-head">
        <Typography variant="h4" component="h1" color="text.primary" fontWeight="600">
          {t('CATEGORIES')}
        </Typography>
        {isCalendarPeriod(period) && days && (
          <PeriodStepper period={period} days={days} onChange={(chosen) => changeFilters(() => ({ period, days: chosen }))} />
        )}
      </Box>

      <CategoryFilterPanel filters={filters} paymentMethods={paymentMethods} onChange={changeFilters} onWrongDates={setHasWrongDates} />

      {(load.failed || isOffline) && <LoadError onRetry={isOffline ? statisticsQuery.refetch : load.retry} />}

      {statistics && !isOffline ? (
        <Box ref={resultsRef} tabIndex={-1} className={`category-results ${isOutdated ? 'outdated' : ''}`} aria-busy={isUpdating}>
          {isEmpty ? (
            <>
              {filteredView}
              <NothingFound filters={filters} categories={statistics.categories} onChange={changeFromResults} />
            </>
          ) : (
            <>
              <CategoryBreakdown
                sections={sections}
                currency={statistics.currency}
                hasRecordFilters={search !== '' || place !== '' || paymentMethodIds.length > 0}
                onChange={changeFilters}
              />
              {filteredView}
              <CategorySummary sections={sections} currency={statistics.currency} />
              <CategoryList
                sections={sections}
                currency={statistics.currency}
                onIncludeAll={() => changeFromResults(includeCategories(excluded))}
              />
            </>
          )}
        </Box>
      ) : !load.failed && !isOffline && (
        <Box className="loading-container">
          <CircularProgress />
        </Box>
      )}
    </Container>
  );
};

export default CategoriesPage;
