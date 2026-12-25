import './challenge-dialog.scss';
import { DialogTitle, useMediaQuery, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { useCreateChallenge, useUpdateChallenge } from '../../services/challengeService';
import type { Challenge, CreateChallengeRequest, UpdateChallengeRequest } from '../../types/challenges';
import AppDialog from '../app-dialog/AppDialog';
import HelpDialogTitle from '../help-hint/HelpDialogTitle';
import ChallengeDialogContent from './ChallengeDialogContent';

interface ChallengeDialogProps {
  open: boolean;
  onClose: () => void;
  challenge?: Challenge;
}

/** Only what the user changed since the dialog opened, so that new reminders do not undo a number set on another device. */
const toUpdateRequest = (challenge: Challenge, { limit, reminders }: CreateChallengeRequest): UpdateChallengeRequest => ({
  ...(limit !== challenge.current.limit && { limit }),
  ...(reminders !== challenge.reminders && { reminders }),
});

function ChallengeDialog({ open, onClose, challenge }: ChallengeDialogProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const createMutation = useCreateChallenge();
  const updateMutation = useUpdateChallenge();
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleClose = () => {
    if (!isSaving) {
      onClose();
    }
  };

  const update = async (openedChallenge: Challenge, data: CreateChallengeRequest) => {
    const changes = toUpdateRequest(openedChallenge, data);
    if (Object.keys(changes).length > 0) {
      await updateMutation.mutateAsync({ id: openedChallenge.id, data: changes });
      toast.success(t('CHALLENGE_UPDATED'));
    }
  };

  const create = async (data: CreateChallengeRequest) => {
    await createMutation.mutateAsync(data);
    toast.success(t('CHALLENGE_CREATED'));
  };

  const handleSubmit = async (data: CreateChallengeRequest, openedChallenge?: Challenge) => {
    await (openedChallenge ? update(openedChallenge, data) : create(data));
    onClose();
  };

  return (
    <AppDialog open={open} onClose={handleClose} id="challenge-dialog" maxWidth="sm" fullWidth fullScreen={isMobile}>
      {challenge ? <HelpDialogTitle title={t('CHALLENGE_EDIT')} help={t('CHALLENGE_EDIT_HELP')} /> : <DialogTitle>{t('CHALLENGE_NEW')}</DialogTitle>}
      <ChallengeDialogContent challenge={challenge} isSaving={isSaving} onSubmit={handleSubmit} onCancel={handleClose} />
    </AppDialog>
  );
}

export default ChallengeDialog;
