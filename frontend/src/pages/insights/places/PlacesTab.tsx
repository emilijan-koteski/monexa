import './places-tab.scss';
import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import HelpHint from '../../../components/help-hint/HelpHint';
import { BudgetPeriod } from '../../../enums/BudgetPeriod';
import { placeSource } from '../../../services/placeService';
import PeriodComparisonView from '../period-comparison/PeriodComparisonView';
import PlaceRanking from './PlaceRanking';

const PERIODS = Object.values(BudgetPeriod);

/** Where the money went in a week, month or year. */
const PlacesTab = () => {
  const { t } = useTranslation();

  return (
    <Box id="places-tab" component="section">
      <Box className="with-help">
        <Typography variant="overline" component="h2" color="text.secondary">{t('PLACES_TITLE')}</Typography>
        <HelpHint about={t('PLACES_TITLE')}>{t('PLACES_HELP')}</HelpHint>
      </Box>
      <PeriodComparisonView source={placeSource} periods={PERIODS}>
        {(comparison) => <PlaceRanking comparison={comparison} />}
      </PeriodComparisonView>
    </Box>
  );
};

export default PlacesTab;
