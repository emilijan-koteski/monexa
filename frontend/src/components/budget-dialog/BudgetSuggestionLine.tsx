import { Box, Link, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { BudgetPeriod } from '../../enums/BudgetPeriod';
import { useBudgetSuggestion } from '../../services/budgetService';
import type { BudgetScope } from '../../types/budgets';
import { formatRoundedAmount, roundSuggestedAmount } from '../../utils/budgets';

interface BudgetSuggestionLineProps {
  scope: BudgetScope;
  period: BudgetPeriod;
  currency: string;
  onUse: (amount: number) => void;
}

/** What the user spent in the last few periods, with one tap to take the average as the limit. */
const BudgetSuggestionLine = ({ scope, period, currency, onUse }: BudgetSuggestionLineProps) => {
  const { t } = useTranslation();
  const { data: suggestion } = useBudgetSuggestion({ ...scope, period, currency });

  if (!suggestion || suggestion.average === null) {
    return null;
  }

  const average = roundSuggestedAmount(suggestion.average);
  const amounts = suggestion.periods.map(({ spent }) => formatRoundedAmount(spent, currency)).join(', ');

  return (
    <Box className="suggestion">
      <Typography variant="body2" color="text.secondary">
        {t(`BUDGET_LAST_${period}`, { count: suggestion.periods.length, amounts })}
      </Typography>
      <Link component="button" type="button" variant="body2" className="suggestion-link" onClick={() => onUse(average)}>
        {t('BUDGET_USE_AVERAGE', { amount: formatRoundedAmount(average, currency) })}
      </Link>
    </Box>
  );
};

export default BudgetSuggestionLine;
