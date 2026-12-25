import { Box, Button, CircularProgress, DialogActions, DialogContent } from '@mui/material';
import { useTranslation } from 'react-i18next';
import LoadError from '../load-error/LoadError';

interface DialogLoadingProps {
  load: { failed: boolean; retry: () => void };
  onCancel: () => void;
}

/** What a dialog shows until its form can open: a spinner or a failed load, always with a way out. */
const DialogLoading = ({ load, onCancel }: DialogLoadingProps) => {
  const { t } = useTranslation();

  return (
    <>
      <DialogContent>
        {load.failed ? <LoadError onRetry={load.retry} /> : <Box className="loading-container"><CircularProgress /></Box>}
      </DialogContent>
      <DialogActions className="dialog-actions">
        <Button onClick={onCancel} className="cancel-button">{t('CANCEL')}</Button>
      </DialogActions>
    </>
  );
};

export default DialogLoading;
