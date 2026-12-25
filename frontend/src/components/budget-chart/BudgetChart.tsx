import './budget-chart.scss';
import { useMemo } from 'react';
import { Box, alpha, useTheme } from '@mui/material';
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
import { useChartStyle } from '../../hooks/useChartStyle';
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
  const { tooltip, labelAxis, valueAxis } = useChartStyle();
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

  const options = useMemo((): ChartOptions<'bar' | 'line'> => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        ...tooltip,
        callbacks: {
          label: ({ dataset, raw }) => (typeof raw === 'number' ? `${dataset.label}: ${formatExactAmount(raw, currency)}` : ''),
        },
      },
    },
    scales: {
      x: { ...labelAxis, ticks: { ...labelAxis.ticks, maxTicksLimit: budgetPeriod === BudgetPeriod.MONTHLY ? MONTH_LABELS : undefined } },
      y: { ...valueAxis, ticks: { ...valueAxis.ticks, callback: (value) => formatExactAmount(Number(value), currency) } },
    },
  }), [budgetPeriod, currency, labelAxis, tooltip, valueAxis]);

  return (
    <Box className="budget-chart">
      <Chart type="bar" data={data} options={options} aria-label={t(budgetPeriod === BudgetPeriod.YEARLY ? 'BUDGET_LEFT_EACH_MONTH' : 'BUDGET_LEFT_EACH_DAY')} />
    </Box>
  );
};

export default BudgetChart;
