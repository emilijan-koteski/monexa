import { Box, ButtonBase, ListItem } from '@mui/material';
import { useSortable } from '@dnd-kit/sortable';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGripVertical } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';

export interface OrderItem {
  id: number;
  name: string;
  color?: string;
}

const SortableRow = ({ item: { id, name, color } }: { item: OrderItem }) => {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    attributes: { roleDescription: t('ORDER_MOVABLE') },
  });

  return (
    <ListItem
      ref={setNodeRef}
      disablePadding
      className={`sortable-row ${isDragging ? 'dragged' : ''}`}
      style={{ transform: transform ? `translateY(${Math.round(transform.y)}px)` : undefined, transition }}
    >
      {color && <Box component="span" className="sortable-dot" style={{ backgroundColor: color }} />}
      <span className="sortable-name">{name}</span>
      <ButtonBase ref={setActivatorNodeRef} {...attributes} {...listeners} className="sortable-handle" aria-label={t('ORDER_MOVE_ITEM', { name })} disableRipple>
        <FontAwesomeIcon icon={faGripVertical} />
      </ButtonBase>
    </ListItem>
  );
};

export default SortableRow;
