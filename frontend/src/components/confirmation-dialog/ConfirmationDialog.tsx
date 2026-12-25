import './confirmation-dialog.scss';
import { useRef } from 'react';
import {
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from '@mui/material';
import AppDialog from '../app-dialog/AppDialog';
import { useTranslation } from 'react-i18next';

interface ConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  messageParams?: Record<string, string>;
  isLoading?: boolean;
  confirmText: string;
  confirmColor:
    | 'error'
    | 'primary'
    | 'secondary'
    | 'success'
    | 'info'
    | 'warning';
}

function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  messageParams,
  isLoading = false,
  confirmText,
  confirmColor = 'primary',
}: ConfirmationDialogProps) {
  const { t } = useTranslation();
  const isConfirming = useRef(false);

  const handleConfirm = async () => {
    if (isConfirming.current) return;
    isConfirming.current = true;
    try {
      await onConfirm();
    } finally {
      isConfirming.current = false;
    }
  };

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      id='confirmation-dialog'
      fullWidth
      maxWidth='sm'
    >
      <DialogTitle>{t(title)}</DialogTitle>
      <DialogContent>
        <DialogContentText>{t(message, messageParams)}</DialogContentText>
      </DialogContent>
      <DialogActions className='dialog-actions'>
        <Button
          onClick={onClose}
          disabled={isLoading}
          className='cancel-button'
        >
          {t('CANCEL')}
        </Button>
        <Button
          onClick={handleConfirm}
          color={confirmColor}
          variant='contained'
          disabled={isLoading}
          className='confirm-button'
        >
          {t(confirmText)}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

export default ConfirmationDialog;
