import type { CSSProperties } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useToday } from '../../../hooks/useToday';
import type { PeriodComparison } from '../../../types/periods';
import { formatExactAmount } from '../../../utils/budgets';
import { formatPeriodName } from '../../../utils/periods';
import { type WantsSummary, formatShare, getWantShare, summarizeWants } from '../../../utils/wants';

interface WantsTotalProps {
  summary: WantsSummary;
  comparison: PeriodComparison;
}

/** The amount that went on wants, as a share of all expenses and beside the share in the period before when that has any. */
const WantsTotal = ({ summary: { wants, total }, comparison }: WantsTotalProps) => {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const { period, statistics, previousDays, previousStatistics } = comparison;
  const { currency } = statistics;
  const previous = summarizeWants(previousStatistics);
  const share = getWantShare(wants, total);

  return (
    <Paper className="wants-total">
      <Box className="total-line">
        <Typography className="total-amount">{formatExactAmount(wants, currency)}</Typography>
        <Typography color="text.secondary">
          {t('WANTS_SHARE', { percent: formatShare(share), total: formatExactAmount(total, currency) })}
        </Typography>
      </Box>
      <Box component="span" className="total-bar" style={{ '--share': `${share}%` } as CSSProperties} />
      {previous.marked.length > 0 && (
        <Typography variant="body2" color="text.secondary">
          {t('WANTS_BEFORE', {
            period: formatPeriodName(period, previousDays, today, i18n.language),
            percent: formatShare(getWantShare(previous.wants, previous.total)),
          })}
        </Typography>
      )}
    </Paper>
  );
};

export default WantsTotal;
