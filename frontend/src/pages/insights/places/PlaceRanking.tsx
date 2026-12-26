import type { CSSProperties } from 'react';
import { Box, List, ListItem, ListItemButton, Paper, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/empty-state/EmptyState';
import { useToday } from '../../../hooks/useToday';
import type { PeriodComparison } from '../../../types/periods';
import type { PlaceStatItem, PlaceStatistics } from '../../../types/places';
import { formatExactAmount } from '../../../utils/budgets';
import { placeCategoriesPath } from '../../../utils/categoryFilters';
import { formatPreviousCount } from '../../../utils/frequency';
import { averageAmount, countVisits } from '../../../utils/places';

/** The places by what was spent there; each opens its categories in the same period. */
const PlaceRanking = ({ comparison }: { comparison: PeriodComparison<PlaceStatistics> }) => {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const { period, days, statistics, previousStatistics } = comparison;
  const { places, withoutPlace, currency } = statistics;
  const money = (amount: number) => formatExactAmount(amount, currency);

  const describeVisits = (item: PlaceStatItem) =>
    item.recordCount === 1 ? '1×' : t('PLACES_VISITS', { times: item.recordCount, average: money(averageAmount(item)) });

  if (places.length === 0) {
    return withoutPlace.recordCount > 0
      ? <EmptyState title={t('PLACES_START_TITLE')} message={t('PLACES_START_MESSAGE')} />
      : <EmptyState title={t('FREQUENCY_EMPTY')} />;
  }

  return (
    <Paper className="places-panel">
      <List disablePadding>
        {places.map((item) => {
          const share = (item.totalAmount / places[0].totalAmount) * 100;

          return (
            <ListItem key={item.place} disablePadding>
              <ListItemButton
                component={RouterLink}
                to={placeCategoriesPath(item.place, period, days, today)}
                className="place-row"
                style={{ '--share': `${share}%` } as CSSProperties}
              >
                <Box className="place-line">
                  <Typography className="place-name">{item.place}</Typography>
                  <Typography className="place-amount">{money(item.totalAmount)}</Typography>
                  <FontAwesomeIcon icon={faChevronRight} className="chevron-icon" />
                </Box>
                <Box component="span" className="place-bar" />
                <Box className="place-line place-details">
                  <span>{describeVisits(item)}</span>
                  <span>{formatPreviousCount(countVisits(previousStatistics, item.place), comparison, today, i18n.language, t)}</span>
                </Box>
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
      {withoutPlace.recordCount > 0 && (
        <Typography className="without-place">
          {t('PLACES_WITHOUT', { count: withoutPlace.recordCount, amount: money(withoutPlace.totalAmount) })}
        </Typography>
      )}
    </Paper>
  );
};

export default PlaceRanking;
