import './budget-chart.scss';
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
} from 'chart.js';
import { Chart } from 'react-chartjs-2';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { BudgetPeriod } from '../../enums/BudgetPeriod';
import { useToday } from '../../hooks/useToday';
import type { SelectedBudgetPeriod } from '../../types/budgets';
import { formatExactAmount, remainingAmounts } from '../../utils/budgets';
import { fromApiDay } from '../../utils/date';
import { dateLocale } from '../../utils/groups';

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip);

interface BudgetChartProps {
  budgetPeriod: BudgetPeriod;
  period: SelectedBudgetPeriod;
  currency: string;
}

const AXIS_FONT_SIZE = 11;
const PHONE_AXIS_FONT_SIZE = 10;
const LATER_BAR_OPACITY = 0.5;
const MONTH_LABELS = 6;
const LABEL_PATTERNS = {
  [BudgetPeriod.WEEKLY]: 'd MMM',
  [BudgetPeriod.MONTHLY]: 'd MMM',
  [BudgetPeriod.YEARLY]: 'LLL',
};

/** Bars for what was left after each day or month, against a line that spends the budget evenly. */
const BudgetChart = ({ budgetPeriod, period, currency }: BudgetChartProps) => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const today = useToday();
  const fontSize = useMediaQuery(theme.breakpoints.down('sm')) ? PHONE_AXIS_FONT_SIZE : AXIS_FONT_SIZE;
  const { limit, series } = period;

  const data = useMemo((): ChartData<'bar' | 'line', (number | null)[], string> => {
    const remaining = remainingAmounts(limit, series, today);
    const barColors = series.map(({ date }, index) => {
      const color = (remaining[index] ?? 0) < 0 ? theme.palette.error.main : theme.palette.secondary.main;
      return date > today ? alpha(color, LATER_BAR_OPACITY) : color;
    });

    return {
      labels: series.map(({ date }) => format(fromApiDay(date), LABEL_PATTERNS[budgetPeriod], { locale: dateLocale(i18n.language) })),
      datasets: [
        {
          type: 'bar',
          label: t('BUDGET_CHART_LEFT'),
          data: remaining,
          backgroundColor: barColors,
          hoverBackgroundColor: barColors,
          borderRadius: 4,
          barPercentage: 0.95,
          categoryPercentage: 0.9,
          order: 1,
        },
        {
          type: 'line',
          label: t('BUDGET_CHART_PACE'),
          data: series.map((_, index) => limit * (1 - (index + 1) / series.length)),
          borderColor: theme.palette.text.primary,
          borderWidth: 2,
          borderDash: [5, 5],
          pointRadius: 0,
          pointHitRadius: 0,
          pointHoverRadius: 0,
        },
      ],
    };
  }, [budgetPeriod, i18n.language, limit, series, t, theme, today]);

  const options = useMemo((): ChartOptions<'bar' | 'line'> => {
    const ticks = { color: theme.palette.text.secondary, font: { size: fontSize } };
    const lineColor = theme.palette.common.white;

    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: theme.palette.background.paper,
          titleColor: theme.palette.text.primary,
          bodyColor: theme.palette.text.primary,
          borderColor: alpha(lineColor, 0.1),
          borderWidth: 1,
          padding: { top: 8, bottom: 8, left: 12, right: 12 },
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            label: ({ dataset, raw }) => (typeof raw === 'number' ? `${dataset.label}: ${formatExactAmount(raw, currency)}` : ''),
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { ...ticks, maxRotation: 0, maxTicksLimit: budgetPeriod === BudgetPeriod.MONTHLY ? MONTH_LABELS : undefined },
        },
        y: {
          grid: { color: alpha(lineColor, 0.05) },
          border: { display: false },
          ticks: { ...ticks, maxTicksLimit: 5, callback: (value) => formatExactAmount(Number(value), currency) },
        },
      },
    };
  }, [budgetPeriod, currency, fontSize, theme]);

  return (
    <Box className="budget-chart">
      <Chart type="bar" data={data} options={options} aria-label={t(budgetPeriod === BudgetPeriod.YEARLY ? 'BUDGET_LEFT_EACH_MONTH' : 'BUDGET_LEFT_EACH_DAY')} />
    </Box>
  );
};

export default BudgetChart;
