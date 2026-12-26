import { useMemo, useState, type CSSProperties } from 'react';
import { Box, useTheme } from '@mui/material';
import { ArcElement, Chart as ChartJS, type ActiveElement, type ChartEvent } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { useTranslation } from 'react-i18next';
import type { CategorySection } from '../../../types/categories';
import { formatRoundedAmount } from '../../../utils/budgets';
import { formatPercent, getShare } from '../../../utils/categoryView';
import { formatCurrencyAmount } from '../../../utils/currency';

ChartJS.register(ArcElement);

interface CategoryRingProps {
  section: CategorySection;
  currency: string;
  isFiltered: boolean;
  isCompact: boolean;
}

/** Ring of the included categories with their total in the middle, or with the category that is pointed at. */
const CategoryRing = ({ section, currency, isFiltered, isCompact }: CategoryRingProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [activeId, setActiveId] = useState<number | null>(null);
  const { type, categories, included, total } = section;

  const data = useMemo(() => ({
    labels: included.map(({ categoryName }) => categoryName),
    datasets: [{
      data: included.map(({ totalAmount }) => totalAmount),
      backgroundColor: included.map(({ color }) => color ?? theme.palette.secondary.main),
      borderColor: theme.palette.background.paper,
      borderWidth: included.length > 1 ? 2 : 0,
      hoverBorderColor: theme.palette.common.white,
      hoverBorderWidth: 2,
    }],
  }), [included, theme]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    onHover: (_: ChartEvent, elements: ActiveElement[]) => setActiveId(elements.length > 0 ? included[elements[0].index].categoryId : null),
  }), [included]);

  const active = included.find(({ categoryId }) => categoryId === activeId);
  const amount = active?.totalAmount ?? total;
  const shownAmount = isCompact ? formatRoundedAmount(amount, currency) : formatCurrencyAmount(amount, currency);
  const isAllExcluded = included.length === 0 && categories.length > 0;
  const ringName = isAllExcluded ? t('ALL_EXCLUDED') : t(isFiltered ? 'TYPE_FILTERED' : type, { type: t(type) });

  return (
    <Box
      className={`category-ring ${included.length === 0 ? 'empty' : ''}`}
      onMouseLeave={() => setActiveId(null)}
      style={{ '--characters': shownAmount.length } as CSSProperties}
    >
      <Doughnut data={data} options={options} aria-label={`${ringName}: ${shownAmount}`} />
      <Box className="ring-center" aria-hidden>
        <span className="ring-label">{active?.categoryName ?? ringName}</span>
        <span className="ring-amount">{shownAmount}</span>
        {active && <span className="ring-label">{formatPercent(getShare(active.totalAmount, total))}</span>}
      </Box>
    </Box>
  );
};

export default CategoryRing;
