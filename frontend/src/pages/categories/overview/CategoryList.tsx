import type { CSSProperties } from 'react';
import { Box, Button, List, ListItem, ListItemButton, Paper, Typography, useTheme } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { Link as RouterLink, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CategoryType } from '../../../enums/CategoryType';
import type { CategorySection } from '../../../types/categories';
import { getExcluded, getShare } from '../../../utils/categoryView';
import { formatRecordAmount } from '../../../utils/currency';

const SMALLEST_BAR_PERCENT = 1;

interface CategoryListProps {
  sections: CategorySection[];
  currency: string;
  onIncludeAll: () => void;
}

/** The included categories by amount; each opens its records with the same filters. */
const CategoryList = ({ sections, currency, onIncludeAll }: CategoryListProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { search } = useLocation();
  const excludedCount = getExcluded(sections).length;
  const isSplit = sections.length > 1;

  return (
    <Box component="section" className="overview-section">
      <Typography variant="overline" component="h2" color="text.secondary">{t('CATEGORY_DETAILS')}</Typography>
      <Paper className="category-list">
        {sections.filter(({ included }) => included.length > 0).map(({ type, included, total }) => (
          <Box key={type} className="category-group">
            {isSplit && <Typography component="h3" className="type-heading">{t(type)}</Typography>}
            <List disablePadding>
              {included.map(({ categoryId, categoryName, color, recordCount, totalAmount }) => {
                const share = Math.max(SMALLEST_BAR_PERCENT, getShare(totalAmount, total));
                const rowStyle = { '--category-color': color ?? theme.palette.secondary.main, '--share': `${share}%` };

                return (
                  <ListItem key={categoryId} disablePadding>
                    <ListItemButton
                      component={RouterLink}
                      to={{ pathname: `/categories/${categoryId}`, search }}
                      className="category-row"
                      style={rowStyle as CSSProperties}
                    >
                      <Box className="category-line">
                        <Box className="category-text">
                          <Typography component="span" className="category-name">{categoryName}</Typography>
                          <span className="category-count">{t('RECORD_COUNT', { count: recordCount })}</span>
                        </Box>
                        <Typography component="span" className="category-amount" data-type={type}>
                          {formatRecordAmount(totalAmount, currency, type === CategoryType.EXPENSE)}
                        </Typography>
                        <FontAwesomeIcon icon={faChevronRight} className="chevron-icon" />
                      </Box>
                      <Box component="span" className="category-bar" />
                    </ListItemButton>
                  </ListItem>
                );
              })}
            </List>
          </Box>
        ))}
        {excludedCount > 0 && (
          <Box className="excluded-note">
            <FontAwesomeIcon icon={faEyeSlash} />
            <span>{t('EXCLUDED_CATEGORIES', { count: excludedCount })}</span>
            <Button className="text-action" onClick={onIncludeAll}>{t('INCLUDE_EXCLUDED')}</Button>
          </Box>
        )}
      </Paper>
    </Box>
  );
};

export default CategoryList;
