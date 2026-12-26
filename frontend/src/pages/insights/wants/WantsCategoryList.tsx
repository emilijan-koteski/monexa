import type { CSSProperties, Ref } from 'react';
import { Box, List, ListItem, ListItemButton, Typography, useTheme } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import type { CategoryStatItem } from '../../../types/responses';
import { formatExactAmount } from '../../../utils/budgets';
import { formatShare, getWantShare } from '../../../utils/wants';

interface WantsCategoryListProps {
  categories: CategoryStatItem[];
  currency: string;
  selectedId?: number;
  selectedRowRef: Ref<HTMLDivElement>;
  onSelect: (category: CategoryStatItem) => void;
}

/** Categories with the part of each that was a want, or with what was spent in them when nothing is marked. */
const WantsCategoryList = ({ categories, currency, selectedId, selectedRowRef, onSelect }: WantsCategoryListProps) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <List disablePadding>
      {categories.map((category) => {
        const { categoryId, categoryName, color, recordCount, totalAmount, wantCount, wantAmount } = category;
        const isMarked = wantCount > 0;
        const share = getWantShare(wantAmount, totalAmount);
        const rowStyle = { '--category-color': color ?? theme.palette.secondary.main, '--share': `${share}%` };

        return (
          <ListItem key={categoryId} disablePadding>
            <ListItemButton
              ref={categoryId === selectedId ? selectedRowRef : undefined}
              onClick={() => onSelect(category)}
              className="wants-row"
              style={rowStyle as CSSProperties}
              aria-haspopup="dialog"
            >
              <Box className="wants-line">
                <Box className="wants-text">
                  <Typography className="wants-name">{categoryName}</Typography>
                  {!isMarked && <span className="wants-details">{t('WANTS_EXPENSES', { count: recordCount })}</span>}
                </Box>
                <Typography className={`wants-amount ${isMarked ? '' : 'quiet'}`}>
                  {formatExactAmount(isMarked ? wantAmount : totalAmount, currency)}
                </Typography>
                <FontAwesomeIcon icon={faChevronRight} className="chevron-icon" />
              </Box>
              {isMarked && (
                <>
                  <Box component="span" className="wants-bar" />
                  <span className="wants-details">
                    {t('WANTS_ROW', { wants: wantCount, count: recordCount, percent: formatShare(share), name: categoryName })}
                  </span>
                </>
              )}
            </ListItemButton>
          </ListItem>
        );
      })}
    </List>
  );
};

export default WantsCategoryList;
