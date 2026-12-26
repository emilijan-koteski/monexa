import './wants-dialog.scss';
import { useMediaQuery, useTheme } from '@mui/material';
import type { BudgetPeriod } from '../../enums/BudgetPeriod';
import type { PeriodDays } from '../../types/periods';
import AppDialog from '../app-dialog/AppDialog';
import WantsDialogContent from './WantsDialogContent';

const HINT_ID = 'wants-dialog-hint';

export interface WantsSelection {
  categoryId: number;
  categoryName: string;
  period: BudgetPeriod;
  days: PeriodDays;
}

interface WantsDialogProps {
  open: boolean;
  onClose: () => void;
  selection: WantsSelection;
}

/** The expenses of a category in a period, where a tap marks one as a want or takes the mark away. */
function WantsDialog({ open, onClose, selection }: WantsDialogProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <AppDialog open={open} onClose={onClose} id="wants-dialog" aria-describedby={HINT_ID} maxWidth="sm" fullWidth fullScreen={isMobile}>
      <WantsDialogContent {...selection} hintId={HINT_ID} onClose={onClose} />
    </AppDialog>
  );
}

export default WantsDialog;
