import type { CSSProperties } from 'react';
import { ButtonBase, useTheme } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import type { CategorySection } from '../../../types/categories';
import { formatPercent, getShare } from '../../../utils/categoryView';

interface CategoryLegendProps {
  section: CategorySection;
  onToggle: (categoryId: number) => void;
}

/** Colours and shares of the categories; tapping one excludes it or brings it back. */
const CategoryLegend = ({ section, onToggle }: CategoryLegendProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { categories, included, total } = section;

  return (
    <ul className="category-legend">
      {categories.map((category) => {
        const { categoryId, categoryName, color, totalAmount } = category;
        const isIncluded = included.includes(category);

        return (
          <li key={categoryId}>
            <ButtonBase
              className="legend-item"
              aria-pressed={isIncluded}
              onClick={() => onToggle(categoryId)}
              style={{ '--category-color': color ?? theme.palette.secondary.main } as CSSProperties}
            >
              <span className="legend-dot" />
              <span className="legend-name">{categoryName}</span>
              <span className="legend-share">
                {isIncluded ? formatPercent(getShare(totalAmount, total)) : (
                  <>
                    <FontAwesomeIcon icon={faEyeSlash} />
                    <span className="excluded-word">{t('CATEGORY_EXCLUDED')}</span>
                  </>
                )}
              </span>
            </ButtonBase>
          </li>
        );
      })}
    </ul>
  );
};

export default CategoryLegend;
