import { Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/empty-state/EmptyState';
import { CategoryView } from '../../../enums/CategoryView';
import type { ChangeFilters } from '../../../hooks/useCategoryFilters';
import type { CategoryFilters } from '../../../types/categories';
import type { CategoryStatItem } from '../../../types/responses';
import { countRecords } from '../../../utils/categoryView';

const TITLES = {
  [CategoryView.INCOME]: 'NO_INCOME_FOUND',
  [CategoryView.EXPENSE]: 'NO_EXPENSES_FOUND',
  [CategoryView.ALL]: 'NO_RECORDS_FOUND',
};

interface NothingFoundProps {
  filters: CategoryFilters;
  categories: CategoryStatItem[];
  onChange: ChangeFilters;
}

/** Explains an empty page, and leads to the other type when the filters do find records there. */
const NothingFound = ({ filters, categories, onChange }: NothingFoundProps) => {
  const { t } = useTranslation();
  const { view, search } = filters;
  const otherView = view === CategoryView.INCOME ? CategoryView.EXPENSE : CategoryView.INCOME;
  const count = countRecords(categories);

  return (
    <EmptyState
      title={t(TITLES[view])}
      message={search ? t('NOTHING_MATCHES', { search }) : t('NOTHING_IN_PERIOD')}
      actions={count > 0 && (
        <Button className="text-action" onClick={() => onChange(() => ({ view: otherView }))}>
          {t(otherView === CategoryView.INCOME ? 'SHOW_INCOME_RECORDS' : 'SHOW_EXPENSE_RECORDS', { count })}
        </Button>
      )}
    />
  );
};

export default NothingFound;
