import { Dialog, type DialogProps } from '@mui/material';
import { useBackToClose } from '../../navigation/useBackToClose';

/** MUI Dialog that the phone's back gesture closes, the same way the Escape key does. While it fades out it ignores taps and keys, so nothing is saved twice. */
function AppDialog({ slotProps, ...props }: DialogProps) {
  const { open, onClose } = props;
  useBackToClose(open, () => onClose?.({}, 'escapeKeyDown'));
  return <Dialog {...props} onClose={open ? onClose : undefined} slotProps={{ ...slotProps, paper: { ...slotProps?.paper, inert: !open } }} />;
}

export default AppDialog;
