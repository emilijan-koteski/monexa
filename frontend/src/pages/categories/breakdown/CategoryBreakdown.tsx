import './category-breakdown.scss';
import { Box, Button, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import HelpHint from '../../../components/help-hint/HelpHint';
import type { ChangeFilters } from '../../../hooks/useCategoryFilters';
import type { CategoryFilters, CategorySection } from '../../../types/categories';
import { includeCategories, toggleId } from '../../../utils/categoryFilters';
import { getExcluded } from '../../../utils/categoryView';
import CategoryLegend from './CategoryLegend';
import CategoryRing from './CategoryRing';

interface CategoryBreakdownProps {
  sections: CategorySection[];
  currency: string;
  hasRecordFilters: boolean;
  onChange: ChangeFilters;
}

/** One ring for each type in view, with a legend that decides which categories the whole page counts. */
const CategoryBreakdown = ({ sections, currency, hasRecordFilters, onChange }: CategoryBreakdownProps) => {
  const { t } = useTranslation();
  const isSplit = sections.length > 1;
  const excluded = getExcluded(sections);
  const hasExcluded = excluded.length > 0;

  const excludeAll = ({ excludedIds }: CategoryFilters) => ({
    excludedIds: [...excludedIds, ...sections.flatMap(({ categories }) => categories.map(({ categoryId }) => categoryId))],
  });

  return (
    <Box component="section" className="category-breakdown">
      <Box className="breakdown-head">
        <Box className="with-help">
          <Typography variant="overline" component="h2" color="text.secondary">{t('CATEGORY_BREAKDOWN')}</Typography>
          <HelpHint about={t('CATEGORY_BREAKDOWN')}>{t('CATEGORY_BREAKDOWN_HELP')}</HelpHint>
        </Box>
        <Button className="text-action" onClick={() => onChange(hasExcluded ? includeCategories(excluded) : excludeAll)}>{t(hasExcluded ? 'INCLUDE_ALL' : 'EXCLUDE_ALL')}</Button>
      </Box>

      <Paper className="breakdown-card">
        <Box className={`breakdown-layout ${isSplit ? 'split' : ''}`}>
          <Box className="breakdown-rings">
            {sections.map((section) => (
              <CategoryRing
                key={section.type}
                section={section}
                currency={currency}
                isFiltered={hasRecordFilters || section.included.length < section.categories.length}
                isCompact={isSplit}
              />
            ))}
          </Box>
          <Box className="breakdown-legends">
            {sections.filter(({ categories }) => categories.length > 0).map((section) => (
              <Box key={section.type}>
                {isSplit && <Typography component="h3" className="type-heading">{t(section.type)}</Typography>}
                <CategoryLegend
                  section={section}
                  onToggle={(id) => onChange(({ excludedIds }) => ({ excludedIds: toggleId(excludedIds, id) }))}
                />
              </Box>
            ))}
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default CategoryBreakdown;
