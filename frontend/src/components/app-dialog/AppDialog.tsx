import { Dialog, type DialogProps } from '@mui/material';
import { useBackToClose } from '../../navigation/useBackToClose';
import { followVisibleArea } from './visibleArea';
import './app-dialog.scss';

/** MUI Dialog that stays above the phone's keyboard and closes on the back gesture. While it fades out it ignores taps and keys, so nothing is saved twice. */
function AppDialog({ slotProps, className, ...props }: DialogProps) {
  const { open, onClose, fullScreen } = props;
  const classes = ['app-dialog', fullScreen && 'full-screen', className].filter(Boolean).join(' ');
  useBackToClose(open, () => onClose?.({}, 'escapeKeyDown'));
  return (
    <Dialog
      {...props}
      ref={followVisibleArea}
      className={classes}
      onClose={open ? onClose : undefined}
      slotProps={{ ...slotProps, paper: { ...slotProps?.paper, inert: !open } }}
    />
  );
}

export default AppDialog;
