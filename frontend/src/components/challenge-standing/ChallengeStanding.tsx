import './challenge-standing.scss';
import type { CSSProperties } from 'react';
import { Box, Typography } from '@mui/material';
import { Trans, useTranslation } from 'react-i18next';
import { ChallengeStatus } from '../../enums/ChallengeStatus';
import type { LimitedChallengePeriod } from '../../types/challenges';
import StatusLabel from '../status-label/StatusLabel';

const MAX_BLOCKS = 31;

interface ChallengeStandingProps {
  period: LimitedChallengePeriod;
  caption: string;
  size?: 'medium' | 'large';
}

const ChallengeBlocks = ({ count, limit }: Pick<LimitedChallengePeriod, 'count' | 'limit'>) => {
  const parts = [
    { kind: 'used', times: Math.min(count, limit) },
    { kind: 'left', times: Math.max(limit - count, 0) },
    { kind: 'over', times: Math.max(count - limit, 0) },
  ];

  return Math.max(count, limit) > MAX_BLOCKS ? (
    <Box className="challenge-blocks bar" aria-hidden>
      {parts.map(({ kind, times }) => <span key={kind} className={kind} style={{ '--times': times } as CSSProperties} />)}
    </Box>
  ) : (
    <Box className="challenge-blocks" aria-hidden>
      {parts.flatMap(({ kind, times }) => Array.from({ length: times }, (_, index) => <span key={`${kind}${index}`} className={kind} />))}
    </Box>
  );
};

/** How many times are left or over in a period, in words and as one block for each time. */
const ChallengeStanding = ({ period, caption, size = 'medium' }: ChallengeStandingProps) => {
  const { t } = useTranslation();
  const { count, limit, left, status } = period;
  const isOver = status === ChallengeStatus.OVER;
  const times = Math.abs(left);

  return (
    <Box className={`challenge-standing ${size}`}>
      <Box className="challenge-figures">
        <Typography component="p" className={`challenge-left ${isOver ? 'over' : ''}`}>
          <Trans t={t} i18nKey={isOver ? 'CHALLENGE_OVER' : 'CHALLENGE_LEFT'} count={times} values={{ count: times }} components={{ amount: <b /> }} />
        </Typography>
        {status !== ChallengeStatus.OK && <StatusLabel over={isOver}>{t(`CHALLENGE_STATUS_${status}`)}</StatusLabel>}
      </Box>
      <ChallengeBlocks count={count} limit={limit} />
      <Typography variant="body2" color="text.secondary">{caption}</Typography>
    </Box>
  );
};

export default ChallengeStanding;
