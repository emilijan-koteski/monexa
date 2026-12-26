import './category-filter-panel.scss';
import { Box, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { useTranslation } from 'react-i18next';
import FilterChip from '../../../components/filter-chip/FilterChip';
import { CategoryView } from '../../../enums/CategoryView';
import { FilterPeriod } from '../../../enums/FilterPeriod';
import type { ChangeFilters } from '../../../hooks/useCategoryFilters';
import { useToday } from '../../../hooks/useToday';
import type { CategoryFilters } from '../../../types/categories';
import type { PaymentMethod } from '../../../types/models';
import { startPeriod } from '../../../utils/categoryFilters';
import CustomDays from './CustomDays';
import PaymentMethodMenu from './PaymentMethodMenu';
import PlaceFilter from './PlaceFilter';
import SearchField from './SearchField';

const VIEWS = [
  { value: CategoryView.INCOME, label: 'INCOME' },
  { value: CategoryView.EXPENSE, label: 'EXPENSE' },
  { value: CategoryView.ALL, label: 'ALL' },
];

const PERIODS = [
  { value: FilterPeriod.WEEKLY, label: 'PERIOD_WEEKLY' },
  { value: FilterPeriod.MONTHLY, label: 'PERIOD_MONTHLY' },
  { value: FilterPeriod.YEARLY, label: 'PERIOD_YEARLY' },
  { value: FilterPeriod.OVERALL, label: 'DATE_RANGE_OVERALL' },
  { value: FilterPeriod.CUSTOM, label: 'DATE_RANGE_CUSTOM' },
];

interface CategoryFilterPanelProps {
  filters: CategoryFilters;
  paymentMethods: PaymentMethod[];
  onChange: ChangeFilters;
  onWrongDates: (areWrong: boolean) => void;
}

/** Everything that decides which records the Categories page is about, except for the excluded categories. */
const CategoryFilterPanel = ({ filters, paymentMethods, onChange, onWrongDates }: CategoryFilterPanelProps) => {
  const { t } = useTranslation();
  const today = useToday();
  const { view, period, days, paymentMethodIds, search, place } = filters;

  const choosePeriod = (chosen: FilterPeriod) => {
    if (chosen !== period) {
      onWrongDates(false);
      onChange((current) => startPeriod(chosen, current.days, today));
    }
  };

  return (
    <Box className="category-filter-panel">
      <ToggleButtonGroup
        exclusive
        size="small"
        value={view}
        onChange={(_, chosen: CategoryView | null) => chosen && onChange(() => ({ view: chosen }))}
        aria-label={t('CATEGORY_TYPE')}
        className="view-toggle"
      >
        {VIEWS.map(({ value, label }) => <ToggleButton key={value} value={value}>{t(label)}</ToggleButton>)}
      </ToggleButtonGroup>

      <Box className="period-filter" role="group" aria-label={t('DATE_RANGE')}>
        {PERIODS.map(({ value, label }) => (
          <FilterChip key={value} label={t(label)} selected={value === period} onClick={() => choosePeriod(value)} />
        ))}
      </Box>

      {period === FilterPeriod.CUSTOM && days && (
        <CustomDays days={days} onChange={(chosen) => onChange(() => ({ period, days: chosen }))} onWrongDates={onWrongDates} />
      )}

      <Box className="record-filters">
        <SearchField value={search} onChange={(text) => onChange(() => ({ search: text }))} />
        <PlaceFilter value={place} onChange={(chosen) => onChange(() => ({ place: chosen }))} />
        <PaymentMethodMenu
          paymentMethods={paymentMethods}
          selectedIds={paymentMethodIds}
          onChange={(update) => onChange((current) => ({ paymentMethodIds: update(current.paymentMethodIds) }))}
        />
      </Box>
    </Box>
  );
};

export default CategoryFilterPanel;
