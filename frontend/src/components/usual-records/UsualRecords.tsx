import './usual-records.scss';
import type { CSSProperties } from 'react';
import { Box, Chip, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useUsualRecords } from '../../services/recordService';
import type { Category } from '../../types/models';
import type { UsualRecord } from '../../types/places';

interface UsualRecordsProps {
  categories: Category[];
  onChoose: (usual: UsualRecord) => void;
}

/** Records that the user adds again and again, each filled in with one tap. Hidden until there are any. */
const UsualRecords = ({ categories, onChoose }: UsualRecordsProps) => {
  const { t } = useTranslation();
  const { data: usualRecords = [] } = useUsualRecords();

  const chips = usualRecords.flatMap((usual) => {
    const category = categories.find(({ id }) => id === usual.categoryId);
    if (!category) return [];
    const label = [usual.description, usual.place].filter(Boolean).join(' · ') || category.name;
    return [{ usual, category, label, key: `${category.id} ${label}` }];
  });

  if (chips.length === 0) {
    return null;
  }

  return (
    <Box className="usual-records" role="group" aria-label={t('USUAL')}>
      <Typography component="span" className="usual-title">{t('USUAL')}</Typography>
      {chips.map(({ usual, category, label, key }) => (
        <Chip
          key={key}
          className="usual-chip"
          variant="outlined"
          icon={<span className="usual-dot" style={{ '--category-color': category.color } as CSSProperties} />}
          label={label}
          onClick={() => onChoose(usual)}
          title={category.name}
        />
      ))}
    </Box>
  );
};

export default UsualRecords;
