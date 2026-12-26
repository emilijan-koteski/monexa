import { Dialog, type DialogProps } from '@mui/material';
import { useBackToClose } from '../../navigation/useBackToClose';
import { followVisibleArea } from './visibleArea';
import './app-dialog.scss';

interface AppDialogProps extends DialogProps {
  hasUnsavedInput?: boolean;
}

/** MUI Dialog that stays above the phone's keyboard and closes on the back gesture, but with unsaved input not on a click beside it. While it fades out it ignores taps and keys, so nothing is saved twice. */
function AppDialog({ slotProps, className, hasUnsavedInput = false, ...props }: AppDialogProps) {
  const { open, onClose, fullScreen } = props;
  const handleClose: DialogProps['onClose'] = (event, reason) => {
    if (!hasUnsavedInput || reason !== 'backdropClick') {
      onClose?.(event, reason);
    }
  };
  const classes = ['app-dialog', fullScreen && 'full-screen', className].filter(Boolean).join(' ');
  useBackToClose(open, () => onClose?.({}, 'escapeKeyDown'));
  return (
    <Dialog
      {...props}
      ref={followVisibleArea}
      className={classes}
      onClose={open ? handleClose : undefined}
      slotProps={{ ...slotProps, paper: { ...slotProps?.paper, inert: !open } }}
    />
  );
}

export default AppDialog;
