import './challenge-card.scss';
import { Box, Card, CardActionArea, Typography, useTheme } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { Challenge } from '../../types/challenges';
import type { Category } from '../../types/models';
import { getChallengeCategory, getChallengeTitle } from '../../utils/challenges';
import ChallengeStanding from '../challenge-standing/ChallengeStanding';

interface ChallengeCardProps {
  challenge: Challenge;
  categories: Category[];
}

const ChallengeCard = ({ challenge, categories }: ChallengeCardProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id, period, current } = challenge;
  const color = getChallengeCategory(challenge, categories)?.color ?? theme.palette.secondary.main;
  const used = t('CHALLENGE_USED', { used: current.count, count: current.limit });

  return (
    <Card className="challenge-card">
      <CardActionArea component={RouterLink} to={`/insights/challenges/${id}`} className="card-action">
        <Box className="card-stripe" sx={{ backgroundColor: color }} />
        <Box className="card-head">
          <Typography variant="subtitle1" component="h3" fontWeight={600} className="card-title">
            {getChallengeTitle(challenge, categories, t)}
          </Typography>
          <FontAwesomeIcon icon={faChevronRight} className="chevron-icon" />
        </Box>
        <ChallengeStanding
          period={current}
          caption={`${used} ${t(`CHALLENGE_THIS_${period}`)} · ${t('DAYS_LEFT', { count: current.daysLeft })}`}
        />
      </CardActionArea>
    </Card>
  );
};

export default ChallengeCard;
