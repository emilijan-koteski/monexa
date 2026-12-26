import './report-card.scss';
import { ButtonBase, Card, CardContent, Typography, useTheme } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { Link as RouterLink } from 'react-router';
import { useTrendReportMonthlyData } from '../../services/trendReportService';
import type { TrendReport } from '../../types/models';
import TrendBarChart from '../trend-bar-chart/TrendBarChart';
import { Currency } from '../../enums/Currency';
import LoadError from '../load-error/LoadError';
import { getReportDisplayName } from '../../pages/insights/utils/getReportDisplayName';

interface ReportCardProps {
  report: TrendReport;
  year: number;
  yearPreset: string;
}

const ReportCard = ({ report, year, yearPreset }: ReportCardProps) => {
  const theme = useTheme();
  const { data: monthlyData, isLoading, isLoadingError, refetch } = useTrendReportMonthlyData(report.id, year);

  const displayName = getReportDisplayName(report);
  const color = report.color || theme.palette.secondary.main;

  return (
    <Card className="report-card" variant="outlined">
      <CardContent className="report-card-content">
        <ButtonBase
          component={RouterLink}
          to={`/insights/${report.id}?yearPreset=${yearPreset}&year=${year}`}
          className="report-card-header"
        >
          <Typography variant="subtitle1" component="h2" fontWeight={600} className="report-title">
            {displayName}
          </Typography>
          <FontAwesomeIcon icon={faChevronRight} className="chevron-icon" />
        </ButtonBase>
        {isLoadingError ? (
          <LoadError onRetry={refetch} />
        ) : (
          <TrendBarChart
            data={monthlyData?.data ?? Array.from({ length: 12 }, (_, i) => ({ month: i + 1, amount: 0 }))}
            color={color}
            currency={monthlyData?.currency ?? Currency.MKD}
            height={150}
            isLoading={isLoading}
          />
        )}
      </CardContent>
    </Card>
  );
};

export default ReportCard;
