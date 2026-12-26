import { memo } from 'react';
import { ButtonBase } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useToggleWant } from '../../services/recordService';
import type { FinancialRecord } from '../../types/models';
import { formatExactAmount } from '../../utils/budgets';
import { fromApiDateTime } from '../../utils/date';
import { dateLocale } from '../../utils/groups';

interface WantRowProps {
  record: FinancialRecord;
  isWant: boolean;
  paymentMethodName?: string;
  onSaveError: () => void;
}

/** One expense that a tap marks or unmarks. The tag keeps its place while it is hidden, so that no row below moves. */
const WantRow = memo(({ record, isWant, paymentMethodName, onSaveError }: WantRowProps) => {
  const { t, i18n } = useTranslation();
  const { id: recordId, amount, currency, date, description, place } = record;
  const name = [description, place].filter(Boolean).join(' · ');
  const toggleWant = useToggleWant({ recordId, isWant }, onSaveError);

  return (
    <li>
      <ButtonBase className="want-row" aria-pressed={isWant} onClick={toggleWant}>
        <span className="want-date">{format(fromApiDateTime(date), 'd MMM', { locale: dateLocale(i18n.language) })}</span>
        <span className="want-details">
          <span className={`want-name ${name ? '' : 'muted'}`}>{name || paymentMethodName}</span>
          <span className="want-value">
            <span className="want-tag">
              <FontAwesomeIcon icon={faCheck} />
              {t('WANTS_TAG')}
            </span>
            <span className="want-amount">{formatExactAmount(Number(amount), currency)}</span>
          </span>
        </span>
      </ButtonBase>
    </li>
  );
});

export default WantRow;
