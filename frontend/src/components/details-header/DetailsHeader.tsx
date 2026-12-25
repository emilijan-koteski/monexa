import './details-header.scss';
import type { Ref } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faEdit, faTrash } from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { useTranslation } from 'react-i18next';

interface HeaderAction {
  label: string;
  onClick: () => void;
}

interface DetailsHeaderProps {
  title: string;
  onBack: () => void;
  edit?: HeaderAction;
  remove?: HeaderAction;
  ref?: Ref<HTMLDivElement>;
}

const ActionButton = ({ action, icon, color }: { action: HeaderAction; icon: IconDefinition; color: 'secondary' | 'error' }) => (
  <IconButton color={color} size="large" onClick={action.onClick} aria-label={action.label}>
    <FontAwesomeIcon icon={icon} fontSize="medium" />
  </IconButton>
);

/** Title of a budget or a challenge, with the way back and the buttons that edit and delete it. */
const DetailsHeader = ({ title, onBack, edit, remove, ref }: DetailsHeaderProps) => {
  const { t } = useTranslation();

  return (
    <Box className="details-header" ref={ref}>
      <IconButton color="primary" onClick={onBack} className="back-button" aria-label={t('BACK')}>
        <FontAwesomeIcon icon={faArrowLeft} />
      </IconButton>
      <Typography variant="h5" component="h1" color="text.primary" fontWeight="600" className="page-title">{title}</Typography>
      {(edit || remove) && (
        <Box className="action-buttons">
          {edit && <ActionButton action={edit} icon={faEdit} color="secondary" />}
          {remove && <ActionButton action={remove} icon={faTrash} color="error" />}
        </Box>
      )}
    </Box>
  );
};

export default DetailsHeader;
