import './frequency-tab.scss';
import { Box } from '@mui/material';
import ChallengeList from './ChallengeList';
import FrequencyRanking from './FrequencyRanking';

const FrequencyTab = () => (
  <Box id="frequency-tab">
    <ChallengeList />
    <FrequencyRanking />
  </Box>
);

export default FrequencyTab;
