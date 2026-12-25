import './challenge-chart.scss';
import { useMemo } from 'react';
import { Box, alpha, useMediaQuery, useTheme } from '@mui/material';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
  type Plugin,
} from 'chart.js';
import { Chart } from 'react-chartjs-2';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { BudgetPeriod } from '../../enums/BudgetPeriod';
import { ChallengeStatus } from '../../enums/ChallengeStatus';
import { useChartStyle } from '../../hooks/useChartStyle';
import { useToday } from '../../hooks/useToday';
import type { ChallengePeriod, ChallengeRepeat } from '../../types/challenges';
import { fromApiDay } from '../../utils/date';
import { dateLocale } from '../../utils/groups';
import { formatPeriodName } from '../../utils/periods';

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip);

interface ChallengeChartProps {
  repeat: ChallengeRepeat;
  history: ChallengePeriod[];
}

type ChartKind = 'bar' | 'line';
type ChartValue = number | null;

const MAX_BAR_WIDTH = 44;
const UNLIMITED_BAR_OPACITY = 0.35;
const LIMIT_LINE_WIDTH = 2;
const LIMIT_LINE_DASH = [5, 5];
const LIMIT_DATASET = 1;
const MAX_LABELS_WHEN_NARROW = 6;
const LABEL_PATTERNS: Record<ChallengeRepeat, string> = {
  [BudgetPeriod.WEEKLY]: 'd MMM',
  [BudgetPeriod.MONTHLY]: 'LLL',
};

const fullPeriodWidthLimitLine: Plugin<ChartKind> = {
  id: 'challengeLimitLine',
  afterDatasetsDraw: ({ ctx, data, scales: { x, y } }) => {
    const { data: limits, borderColor } = data.datasets[LIMIT_DATASET];
    const periodWidth = x.width / limits.length;

    ctx.save();
    ctx.strokeStyle = borderColor as string;
    ctx.lineWidth = LIMIT_LINE_WIDTH;
    ctx.setLineDash(LIMIT_LINE_DASH);
    ctx.beginPath();
    limits.forEach((limit, index) => {
      if (typeof limit !== 'number') return;
      const left = x.left + index * periodWidth;
      const height = y.getPixelForValue(limit);
      if (typeof limits[index - 1] === 'number') {
        ctx.lineTo(left, height);
      } else {
        ctx.moveTo(left, height);
      }
      ctx.lineTo(left + periodWidth, height);
    });
    ctx.stroke();
    ctx.restore();
  },
};
const PLUGINS = [fullPeriodWidthLimitLine];

/** Bars for how often a category was used in each period, against the limit from the period in which the challenge started. */
const ChallengeChart = ({ repeat, history }: ChallengeChartProps) => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const today = useToday();
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'));
  const { tooltip, labelAxis, valueAxis } = useChartStyle();
  const { language } = i18n;
  const periods = useMemo(() => [...history].reverse(), [history]);
  const names = useMemo(() => periods.map((period) => formatPeriodName(repeat, period, today, language)), [language, periods, repeat, today]);

  const labels = useMemo(() => {
    const step = isNarrow ? Math.ceil(periods.length / MAX_LABELS_WHEN_NARROW) : 1;
    return periods.map(({ periodStart }, index) => {
      const isCurrentOrStepBefore = (periods.length - 1 - index) % step === 0;
      return isCurrentOrStepBefore ? format(fromApiDay(periodStart), LABEL_PATTERNS[repeat], { locale: dateLocale(language) }) : '';
    });
  }, [isNarrow, language, periods, repeat]);

  const data = useMemo((): ChartData<ChartKind, ChartValue[], string> => {
    const barColors = periods.map(({ status }) => {
      if (status === null) return alpha(theme.palette.secondary.main, UNLIMITED_BAR_OPACITY);
      return status === ChallengeStatus.OVER ? theme.palette.error.main : theme.palette.secondary.main;
    });

    return {
      labels,
      datasets: [
        {
          type: 'bar',
          label: t('CHALLENGE_CHART_TIMES'),
          data: periods.map(({ count }) => count),
          backgroundColor: barColors,
          hoverBackgroundColor: barColors,
          borderRadius: 4,
          maxBarThickness: MAX_BAR_WIDTH,
        },
        {
          type: 'line',
          label: t('CHALLENGE_CHART_LIMIT'),
          data: periods.map(({ limit }) => limit),
          borderColor: theme.palette.text.primary,
          showLine: false,
          pointRadius: 0,
          pointHitRadius: 0,
          pointHoverRadius: 0,
        },
      ],
    };
  }, [labels, periods, t, theme]);

  const options = useMemo((): ChartOptions<ChartKind> => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { ...tooltip, callbacks: { title: ([item]) => names[item.dataIndex] } },
    },
    scales: {
      x: { ...labelAxis, ticks: { ...labelAxis.ticks, autoSkip: false } },
      y: { ...valueAxis, beginAtZero: true, ticks: { ...valueAxis.ticks, precision: 0 } },
    },
  }), [labelAxis, names, tooltip, valueAxis]);

  const summary = periods.map(({ count, limit }, index) =>
    `${names[index]}: ${limit === null ? count : t('CHALLENGE_USED', { used: count, count: limit })}`);

  return (
    <Box className="challenge-chart">
      <Chart type="bar" data={data} options={options} plugins={PLUGINS} aria-label={`${t(`CHALLENGE_TIMES_EACH_${repeat}`)}. ${summary.join(', ')}`} />
    </Box>
  );
};

export default ChallengeChart;
