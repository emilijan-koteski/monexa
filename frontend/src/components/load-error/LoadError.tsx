import { Alert, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';

interface LoadErrorProps {
  message?: string;
  onRetry: () => void;
}

/** Stands in for data that could not be loaded, so a failed request never looks like an empty list. */
function LoadError({ message, onRetry }: LoadErrorProps) {
  const { t } = useTranslation();

  return (
    <Alert
      severity="error"
      action={<Button color="inherit" size="small" onClick={onRetry}>{t('TRY_AGAIN')}</Button>}
    >
      {message ?? t('LOAD_ERROR')}
    </Alert>
  );
}

export default LoadError;
