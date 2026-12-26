import './challenge-slot.scss';
import type { Ref } from 'react';
import { ButtonBase } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrophy } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';

const EMPTY_BLOCKS = 5;

interface ChallengeSlotProps {
  ref?: Ref<HTMLButtonElement>;
  onClick: () => void;
}

/** The open place after the last challenge, where the next one starts. */
const ChallengeSlot = ({ ref, onClick }: ChallengeSlotProps) => {
  const { t } = useTranslation();

  return (
    <ButtonBase ref={ref} onClick={onClick} className="challenge-slot" aria-haspopup="dialog">
      <span className="slot-badge">
        <FontAwesomeIcon icon={faTrophy} />
      </span>
      <span className="slot-label">{t('CHALLENGE_NEW')}</span>
      <span className="slot-blocks" aria-hidden>
        {Array.from({ length: EMPTY_BLOCKS }, (_, index) => <span key={index} />)}
      </span>
    </ButtonBase>
  );
};

export default ChallengeSlot;
