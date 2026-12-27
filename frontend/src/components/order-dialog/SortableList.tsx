import { List } from '@mui/material';
import {
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useTranslation } from 'react-i18next';
import SortableRow, { type OrderItem } from './SortableRow';

interface SortableListProps {
  items: OrderItem[];
  onChange: (items: OrderItem[]) => void;
  onDragging: (isDragging: boolean) => void;
}

/** List that is arranged by dragging the handles, or with the keyboard while a handle has the focus. */
const SortableList = ({ items, onChange, onDragging }: SortableListProps) => {
  const { t } = useTranslation();
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const indexOf = (itemId: UniqueIdentifier) => items.findIndex(({ id }) => id === itemId);

  const describe = (key: string, itemId: UniqueIdentifier, placeId: UniqueIdentifier = itemId) =>
    t(key, { name: items[indexOf(itemId)]?.name, position: indexOf(placeId) + 1, total: items.length });

  const announcements: Announcements = {
    onDragStart: ({ active }) => describe('ORDER_POSITION', active.id),
    onDragOver: ({ active, over }) => describe('ORDER_POSITION', active.id, over?.id),
    onDragEnd: ({ active, over }) => describe('ORDER_PUT_DOWN', active.id, over?.id),
    onDragCancel: ({ active }) => describe('ORDER_PUT_DOWN', active.id),
  };

  const drop = ({ active, over }: DragEndEvent) => {
    onDragging(false);
    if (over && over.id !== active.id) {
      onChange(arrayMove(items, indexOf(active.id), indexOf(over.id)));
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{ announcements, screenReaderInstructions: { draggable: t('ORDER_KEYS') } }}
      onDragStart={() => onDragging(true)}
      onDragEnd={drop}
      onDragCancel={() => onDragging(false)}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <List disablePadding className="sortable-list">
          {items.map((item) => <SortableRow key={item.id} item={item} />)}
        </List>
      </SortableContext>
    </DndContext>
  );
};

export default SortableList;
