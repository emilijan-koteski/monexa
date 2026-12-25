import './category-pie-chart.scss';
import { useMemo, useState, type CSSProperties } from 'react';
import { Box, ButtonBase, Typography, Stack, ToggleButton, ToggleButtonGroup, useTheme } from '@mui/material';
import { Chart as ChartJS, ArcElement, Tooltip } from 'chart.js';
import type { TooltipItem } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { useTranslation } from 'react-i18next';
import { CategoryType } from '../../enums/CategoryType';
import { formatCurrencyAmount } from '../../utils/currency';
import type { CategoryStatItem } from '../../types/responses.ts';

ChartJS.register(ArcElement, Tooltip);

interface CategoryPieChartProps {
  categories: CategoryStatItem[];
  currency: string;
  isLoading?: boolean;
}

type ChartView = 'income' | 'expense';

const DEFAULT_COLORS = [
  '#FF5733', '#4EFF33', '#33CFFF', '#FF33A8', '#FF3333',
  '#FF9F33', '#F433FF', '#33FFD1', '#A833FF', '#FFD733',
  '#33FF57', '#8A8A8A', '#33FFB5',
];

const CategoryPieChart = ({ categories, currency, isLoading }: CategoryPieChartProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [chartView, setChartView] = useState<ChartView>('expense');
  const [hiddenIds, setHiddenIds] = useState<number[]>([]);

  const slices = useMemo(() => {
    const type = chartView === 'income' ? CategoryType.INCOME : CategoryType.EXPENSE;
    const inView = categories.filter((cat) => cat.categoryType === type);
    const total = inView.reduce((sum, cat) => sum + Math.abs(cat.totalAmount), 0);

    return inView.map((cat, index) => {
      const amount = Math.abs(cat.totalAmount);
      return {
        id: cat.categoryId,
        name: cat.categoryName,
        amount,
        share: `${total > 0 ? ((amount / total) * 100).toFixed(1) : '0'}%`,
        color: cat.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length],
      };
    });
  }, [categories, chartView]);

  const visibleSlices = useMemo(() => slices.filter((slice) => !hiddenIds.includes(slice.id)), [slices, hiddenIds]);

  const chartData = useMemo(() => ({
    labels: visibleSlices.map((slice) => slice.name),
    datasets: [{
      data: visibleSlices.map((slice) => slice.amount),
      backgroundColor: visibleSlices.map((slice) => slice.color),
      borderColor: 'rgba(30, 30, 30, 0.8)',
      borderWidth: 2,
      hoverBorderColor: '#fff',
      hoverBorderWidth: 2,
    }],
  }), [visibleSlices]);

  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    cutout: '60%',
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: theme.palette.background.paper,
        titleColor: theme.palette.text.primary,
        bodyColor: theme.palette.text.primary,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        padding: { top: 8, bottom: 8, left: 12, right: 12 },
        cornerRadius: 8,
        displayColors: true,
        bodyFont: {
          size: 14,
        },
        callbacks: {
          label: (context: TooltipItem<'doughnut'>) =>
            ` ${formatCurrencyAmount(context.raw as number, currency)} (${visibleSlices[context.dataIndex]?.share})`,
        },
      },
    },
  }), [visibleSlices, currency, theme.palette.text.primary, theme.palette.background.paper]);

  const toggleSlice = (id: number) => {
    setHiddenIds((ids) => (ids.includes(id) ? ids.filter((hiddenId) => hiddenId !== id) : [...ids, id]));
  };

  const handleViewChange = (_: React.MouseEvent<HTMLElement>, newView: ChartView | null) => {
    if (newView !== null) {
      setChartView(newView);
    }
  };

  if (isLoading || !categories.length) {
    return null;
  }

  return (
    <Box id="category-pie-chart">
      <Box className="chart-header">
        <Typography variant="overline" component="h2" color="text.secondary" className="section-title">
          {t('CATEGORY_BREAKDOWN')}
        </Typography>
        <ToggleButtonGroup
          value={chartView}
          exclusive
          onChange={handleViewChange}
          size="small"
          className="view-toggle"
        >
          <ToggleButton value="income">{t('INCOME')}</ToggleButton>
          <ToggleButton value="expense">{t('EXPENSE')}</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {slices.length > 0 ? (
        <Box className="chart-wrapper">
          <Box className="chart-canvas">
            <Doughnut data={chartData} options={chartOptions} aria-label={t('CATEGORY_BREAKDOWN')} />
          </Box>
          <Box component="ul" className="chart-legend">
            {slices.map((slice) => {
              const isVisible = !hiddenIds.includes(slice.id);
              return (
                <li key={slice.id}>
                  <ButtonBase
                    className="legend-item"
                    aria-pressed={isVisible}
                    onClick={() => toggleSlice(slice.id)}
                    style={{ '--slice-color': slice.color } as CSSProperties}
                  >
                    <span className="legend-dot" />
                    <span className="legend-name">{slice.name}</span>
                    <span className="legend-share">{slice.share}</span>
                  </ButtonBase>
                </li>
              );
            })}
          </Box>
        </Box>
      ) : (
        <Stack className="empty-state" alignItems="center" justifyContent="center">
          <Typography variant="body2" color="text.secondary">
            {t('NO_CATEGORY_DATA')}
          </Typography>
        </Stack>
      )}
    </Box>
  );
};

export default CategoryPieChart;
