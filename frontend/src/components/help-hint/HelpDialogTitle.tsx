import './help-hint.scss';
import type { ReactNode } from 'react';
import { Box, DialogTitle } from '@mui/material';
import HelpHint from './HelpHint';

interface HelpDialogTitleProps {
  title: string;
  help: ReactNode;
  startAdornment?: ReactNode;
}

/** Dialog title with a help button beside it, kept outside the heading so it is not read as part of the name. */
const HelpDialogTitle = ({ title, help, startAdornment }: HelpDialogTitleProps) => (
  <Box className="help-dialog-title">
    {startAdornment}
    <DialogTitle>{title}</DialogTitle>
    <HelpHint about={title}>{help}</HelpHint>
  </Box>
);

export default HelpDialogTitle;
