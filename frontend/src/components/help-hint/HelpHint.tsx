import './help-hint.scss';
import { useState } from 'react';
import type { KeyboardEvent, ReactNode, SyntheticEvent } from 'react';
import { Box, ClickAwayListener, IconButton, Tooltip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleQuestion } from '@fortawesome/free-regular-svg-icons';
import { useTranslation } from 'react-i18next';

const LEAVE_DELAY_MS = 150;

interface HelpHintProps {
  about: string;
  children: ReactNode;
}

/** Question mark that explains the title or field beside it: shown on hover, kept open by a click or tap. */
const HelpHint = ({ about, children }: HelpHintProps) => {
  const { t } = useTranslation();
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || pinned;

  const close = () => {
    setHovered(false);
    setPinned(false);
  };

  const handleClose = (event: Event | SyntheticEvent) => (event.type === 'keydown' ? close() : setHovered(false));

  const handleKeyDown = (event: KeyboardEvent) => {
    if (open && event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
  };

  return (
    <ClickAwayListener onClickAway={() => setPinned(false)}>
      <Box component="span" className="help-hint">
        <Tooltip
          open={open}
          onOpen={() => setHovered(true)}
          onClose={handleClose}
          title={children}
          placement="top"
          describeChild
          arrow
          disableFocusListener
          disableTouchListener
          leaveDelay={LEAVE_DELAY_MS}
          slotProps={{
            tooltip: { className: 'help-hint-popup', onClick: close },
            arrow: { className: 'help-hint-arrow' },
          }}
        >
          <IconButton
            size="small"
            className="help-hint-button"
            aria-label={t('HELP_ABOUT', { name: about })}
            aria-expanded={open}
            onClick={() => (pinned ? close() : setPinned(true))}
            onKeyDown={handleKeyDown}
          >
            <FontAwesomeIcon icon={faCircleQuestion} />
          </IconButton>
        </Tooltip>
      </Box>
    </ClickAwayListener>
  );
};

export default HelpHint;
