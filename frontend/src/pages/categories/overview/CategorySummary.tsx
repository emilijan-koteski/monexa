import { Box, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { CategoryType } from '../../../enums/CategoryType';
import type { CategorySection } from '../../../types/categories';
import { countRecords, getExcluded } from '../../../utils/categoryView';
import { formatCurrencyAmount, formatRecordAmount } from '../../../utils/currency';

const TYPE_LABELS = { [CategoryType.INCOME]: 'TOTAL_INCOME', [CategoryType.EXPENSE]: 'TOTAL_EXPENSE' };

interface SummaryItem {
  label: string;
  value: string;
  tone?: CategoryType;
}

interface CategorySummaryProps {
  sections: CategorySection[];
  currency: string;
}

const toneOf = (type: CategoryType, value: string) => (/[+-]/.test(value) ? type : undefined);

/** Totals of the included categories: for one type with the number of records, for both types with the balance. */
const CategorySummary = ({ sections, currency }: CategorySummaryProps) => {
  const { t } = useTranslation();
  const excludedCount = getExcluded(sections).length;
  const isSplit = sections.length > 1;

  const toItem = (label: string, amount: number, type: CategoryType): SummaryItem => {
    const value = formatRecordAmount(Math.abs(amount), currency, type === CategoryType.EXPENSE);
    return { label: t(label), value, tone: toneOf(type, value) };
  };

  const totals = sections.map(({ type, total }) => toItem(TYPE_LABELS[type], total, type)).reverse();
  const balance = sections.reduce((sum, { type, total }) => sum + (type === CategoryType.INCOME ? total : -total), 0);
  const items = isSplit
    ? [...totals, toItem('NET_BALANCE', balance, balance < 0 ? CategoryType.EXPENSE : CategoryType.INCOME)]
    : [...totals, { label: t('RECORDS'), value: String(countRecords(sections[0].included)) }];

  return (
    <Box component="section" className="overview-section">
      <Typography variant="overline" component="h2" color="text.secondary">{t('TOTAL_SUMMARY')}</Typography>
      <Paper className="category-summary">
        <Box component="dl" className={`summary-items ${isSplit ? 'split' : ''}`}>
          {items.map(({ label, value, tone }: SummaryItem) => (
            <Box key={label} className="summary-item">
              <Typography component="dt" className="summary-label">{label}</Typography>
              <Typography component="dd" className="summary-value" data-type={tone}>{value}</Typography>
            </Box>
          ))}
        </Box>
        {excludedCount > 0 && (
          <Typography className="summary-note">
            {isSplit
              ? t('EXCLUDED_NOT_COUNTED', { count: excludedCount })
              : t('TOTAL_WITH_EXCLUDED', { amount: formatCurrencyAmount(sections[0].fullTotal, currency), count: excludedCount })}
          </Typography>
        )}
      </Paper>
    </Box>
  );
};

export default CategorySummary;
