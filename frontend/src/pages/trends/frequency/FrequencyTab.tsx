import './frequency-tab.scss';
import { Box } from '@mui/material';
import ChallengeList from './ChallengeList';
import FrequencyRanking from './FrequencyRanking';

const FrequencyTab = ({ onNewChallenge }: { onNewChallenge: () => void }) => (
  <Box id="frequency-tab">
    <ChallengeList onNew={onNewChallenge} />
    <FrequencyRanking />
  </Box>
);

export default FrequencyTab;
