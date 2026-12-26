import { Box, Button, Chip, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import type { ChangeFilters } from '../../../hooks/useCategoryFilters';
import type { CategoryFilters } from '../../../types/categories';
import type { PaymentMethod } from '../../../types/models';
import type { CategoryStatItem } from '../../../types/responses';
import { includeCategories } from '../../../utils/categoryFilters';

const MAX_NAMED_CATEGORIES = 2;
const NO_FILTERS = { excludedIds: [], search: '', place: '', paymentMethodIds: [] };

interface FilterToken {
  label: string;
  remove: (current: CategoryFilters) => Partial<CategoryFilters>;
}

interface FilteredViewBarProps {
  filters: CategoryFilters;
  excluded: CategoryStatItem[];
  paymentMethods: PaymentMethod[];
  onChange: ChangeFilters;
}

const toExcludedTokens = (excluded: CategoryStatItem[], t: TFunction): FilterToken[] =>
  excluded.length > MAX_NAMED_CATEGORIES
    ? [{ label: t('WITHOUT_CATEGORIES', { count: excluded.length }), remove: includeCategories(excluded) }]
    : excluded.map((category) => ({ label: t('WITHOUT_CATEGORY', { name: category.categoryName }), remove: includeCategories([category]) }));

/** Says that the numbers below are not everything, and why, with a way to take each filter off. */
const FilteredViewBar = ({ filters, excluded, paymentMethods, onChange }: FilteredViewBarProps) => {
  const { t } = useTranslation();
  const { search, place, paymentMethodIds } = filters;
  const methodNames = paymentMethods.filter(({ id }) => paymentMethodIds.includes(id)).map(({ name }) => name).join(', ');

  const tokens = [
    ...toExcludedTokens(excluded, t),
    ...(search ? [{ label: t('QUOTED', { text: search }), remove: () => ({ search: '' }) }] : []),
    ...(place ? [{ label: place, remove: () => ({ place: '' }) }] : []),
    ...(methodNames ? [{ label: methodNames, remove: () => ({ paymentMethodIds: [] }) }] : []),
  ];

  if (tokens.length === 0) {
    return null;
  }

  return (
    <Box className="filtered-view" role="group" aria-label={t('FILTERED_VIEW')}>
      <Typography component="p" className="filtered-title">{t('FILTERED_VIEW')}</Typography>
      {tokens.map(({ label, remove }) => (
        <Chip
          key={label}
          className="filter-token"
          label={<><span className="token-name">{label}</span><FontAwesomeIcon icon={faXmark} /></>}
          onClick={() => onChange(remove)}
          aria-label={t('REMOVE_FILTER', { name: label })}
        />
      ))}
      <Button className="text-action" onClick={() => onChange(() => NO_FILTERS)}>{t('RESET_FILTERS')}</Button>
    </Box>
  );
};

export default FilteredViewBar;
