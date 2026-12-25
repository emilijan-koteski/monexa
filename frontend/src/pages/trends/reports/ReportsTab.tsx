import { useState } from 'react';
import { Box, CircularProgress, MenuItem, Select, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/empty-state/EmptyState';
import FilterChip from '../../../components/filter-chip/FilterChip';
import LoadError from '../../../components/load-error/LoadError';
import ReportCard from '../../../components/report-card/ReportCard';
import { YearPreset } from '../../../enums/YearPreset';
import { useMergedSearchParams } from '../../../hooks/useMergedSearchParams';
import { useToday } from '../../../hooks/useToday';
import { useTrendReports } from '../../../services/trendReportService';
import { fromApiDay } from '../../../utils/date';
import { getReportDisplayName } from '../utils/getReportDisplayName';
import { getYearOptions } from '../utils/getYearOptions';

const ReportsTab = () => {
  const { t } = useTranslation();
  const [searchParams, mergeSearchParams] = useMergedSearchParams();
  const currentYear = fromApiDay(useToday()).getFullYear();

  const presetParam = (searchParams.get('yearPreset') as YearPreset) || YearPreset.THIS_YEAR;
  const yearParam = searchParams.get('year');

  const [yearPreset, setYearPreset] = useState<YearPreset>(presetParam);
  const [customYear, setCustomYear] = useState<number>(
    yearParam ? parseInt(yearParam) : currentYear,
  );

  const { data: reports, isLoading, isLoadingError, refetch } = useTrendReports();

  const getActiveYear = (): number => {
    if (yearPreset === YearPreset.THIS_YEAR) return currentYear;
    if (yearPreset === YearPreset.LAST_YEAR) return currentYear - 1;
    return customYear;
  };

  const activeYear = getActiveYear();

  const updateUrlParams = (preset: YearPreset, year: number) => {
    mergeSearchParams({ yearPreset: preset, year: year.toString() });
  };

  const handlePresetChange = (preset: YearPreset) => {
    setYearPreset(preset);
    const year =
      preset === YearPreset.THIS_YEAR
        ? currentYear
        : preset === YearPreset.LAST_YEAR
          ? currentYear - 1
          : customYear;
    updateUrlParams(preset, year);
  };

  const handleCustomYearChange = (year: number) => {
    setCustomYear(year);
    updateUrlParams(YearPreset.CUSTOM, year);
  };

  const sortedReports = [...(reports ?? [])].sort((a, b) =>
    getReportDisplayName(a).localeCompare(getReportDisplayName(b)),
  );

  return (
    <>
      <Box className="year-filter">
        <FilterChip
          label={t('THIS_YEAR')}
          selected={yearPreset === YearPreset.THIS_YEAR}
          onClick={() => handlePresetChange(YearPreset.THIS_YEAR)}
        />
        <FilterChip
          label={t('LAST_YEAR')}
          selected={yearPreset === YearPreset.LAST_YEAR}
          onClick={() => handlePresetChange(YearPreset.LAST_YEAR)}
        />
        <FilterChip
          label={t('CUSTOM')}
          selected={yearPreset === YearPreset.CUSTOM}
          onClick={() => handlePresetChange(YearPreset.CUSTOM)}
        />
        {yearPreset === YearPreset.CUSTOM && (
          <Select
            value={customYear}
            onChange={(e) => handleCustomYearChange(Number(e.target.value))}
            size="small"
            className="year-select"
            inputProps={{ 'aria-label': t('YEAR') }}
          >
            {getYearOptions(currentYear).map((y) => (
              <MenuItem key={y} value={y}>
                {y}
              </MenuItem>
            ))}
          </Select>
        )}
      </Box>

      {isLoading ? (
        <Box className="loading-container">
          <CircularProgress />
        </Box>
      ) : isLoadingError ? (
        <LoadError onRetry={refetch} />
      ) : sortedReports.length > 0 ? (
        <Stack gap={{ xs: 1, sm: 2 }} className="reports-list">
          {sortedReports.map((report) => (
            <ReportCard key={report.id} report={report} year={activeYear} yearPreset={yearPreset} />
          ))}
        </Stack>
      ) : (
        <EmptyState title={t('NO_TREND_REPORTS_TITLE')} message={t('NO_TREND_REPORTS_MESSAGE')} />
      )}
    </>
  );
};

export default ReportsTab;
