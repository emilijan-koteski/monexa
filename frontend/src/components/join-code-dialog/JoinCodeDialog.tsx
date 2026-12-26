import { useEffect, useState, type FormEvent } from 'react';
import { Button, DialogActions, DialogContent, TextField } from '@mui/material';
import AppDialog from '../app-dialog/AppDialog';
import HelpDialogTitle from '../help-hint/HelpDialogTitle';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { formatInviteInput } from '../../utils/groups';

interface JoinCodeDialogProps {
  open: boolean;
  onClose: () => void;
}

const CODE_LENGTH = 9;

function JoinCodeDialog({ open, onClose }: JoinCodeDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [code, setCode] = useState('');

  useEffect(() => {
    if (open) {
      setCode('');
    }
  }, [open]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code.length === CODE_LENGTH) {
      navigate(`/join/${code}`);
    }
  };

  return (
    <AppDialog open={open} onClose={onClose} maxWidth="xs" fullWidth id="join-code-dialog">
      <HelpDialogTitle title={t('GROUP_JOIN_WITH_CODE')} help={t('GROUP_JOIN_CODE_HINT')} />
      <DialogContent>
        <form id="join-code-form" onSubmit={submit}>
          <TextField
            value={code}
            onChange={(event) => setCode(formatInviteInput(event.target.value))}
            label={t('GROUP_INVITE_CODE')}
            placeholder="XXXX-XXXX"
            fullWidth
            margin="dense"
            autoFocus
            slotProps={{ htmlInput: { autoComplete: 'off', autoCapitalize: 'characters', style: { letterSpacing: '0.2em', fontSize: '1.4rem', textAlign: 'center' } } }}
          />
        </form>
      </DialogContent>
      <DialogActions className="dialog-actions">
        <Button onClick={onClose}>{t('CANCEL')}</Button>
        <Button type="submit" form="join-code-form" variant="contained" disabled={code.length !== CODE_LENGTH}>{t('GROUP_CONTINUE')}</Button>
      </DialogActions>
    </AppDialog>
  );
}

export default JoinCodeDialog;
