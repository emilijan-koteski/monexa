import './order-dialog.scss';
import { useEffect, useState } from 'react';
import { Box, Button, CircularProgress, DialogActions, DialogContent, Typography, useMediaQuery, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { useSingleRun } from '../../hooks/useSingleRun';
import { isSameOrder, sortByName } from '../../utils/order';
import AppDialog from '../app-dialog/AppDialog';
import FilterChip from '../filter-chip/FilterChip';
import HelpDialogTitle from '../help-hint/HelpDialogTitle';
import SortableList from './SortableList';
import type { OrderItem } from './SortableRow';

const NAME_ORDERS = [
  { label: 'ORDER_A_TO_Z', descending: false },
  { label: 'ORDER_Z_TO_A', descending: true },
];

export interface OrderDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  items: OrderItem[];
  isSaving: boolean;
  onSave: (ids: number[]) => Promise<unknown>;
}

/** Arranges items by dragging, or by name with one tap. Nothing changes until it is saved. */
const OrderDialog = ({ open, onClose, title, items, isSaving, onSave }: OrderDialogProps) => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [arranged, setArranged] = useState<OrderItem[] | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const shown = arranged ?? items;
  const isChanged = !isSameOrder(shown, items);

  useEffect(() => {
    if (open) {
      setArranged(null);
    }
  }, [open]);

  const handleClose = () => {
    if (!isSaving && !isDragging) {
      onClose();
    }
  };

  const save = useSingleRun(async () => {
    if (!isChanged) {
      onClose();
      return;
    }
    try {
      await onSave(shown.map(({ id }) => id));
      toast.success(t('ORDER_SAVED'));
      onClose();
    } catch {
      toast.error(t('ORDER_SAVE_ERROR'));
    }
  });

  return (
    <AppDialog
      open={open}
      onClose={handleClose}
      id="order-dialog"
      hasUnsavedInput={isChanged}
      disableEscapeKeyDown={isDragging}
      maxWidth="xs"
      fullWidth
      fullScreen={isMobile}
    >
      <HelpDialogTitle title={title} help={t('ORDER_HELP')} />

      <DialogContent>
        <Box className="name-orders" role="group" aria-label={t('ORDER_BY_NAME')}>
          <Typography component="span" className="name-orders-title">{t('ORDER_BY_NAME')}</Typography>
          {NAME_ORDERS.map(({ label, descending }) => {
            const sorted = sortByName(shown, i18n.language, descending);
            return <FilterChip key={label} label={t(label)} selected={isSameOrder(sorted, shown)} onClick={() => setArranged(sorted)} />;
          })}
        </Box>

        <SortableList items={shown} onChange={setArranged} onDragging={setIsDragging} />
      </DialogContent>

      <DialogActions className="dialog-actions">
        <Button onClick={handleClose} disabled={isSaving} className="cancel-button">{t('CANCEL')}</Button>
        <Button variant="contained" onClick={save} disabled={isSaving} className="submit-button">
          {isSaving ? <CircularProgress size={24} /> : t('GROUP_SAVE')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
};

export default OrderDialog;
