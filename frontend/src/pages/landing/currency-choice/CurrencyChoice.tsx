import './currency-choice.scss';
import { useTranslation } from 'react-i18next';
import type { Currency } from '../../../enums/Currency';
import { SAMPLE_CURRENCIES } from '../sampleMonth';

interface CurrencyChoiceProps {
  value: Currency;
  onChange: (currency: Currency) => void;
}

function CurrencyChoice({ value, onChange }: CurrencyChoiceProps) {
  const { t } = useTranslation();

  return (
    <div className="landing-currency-choice" role="group" aria-label={t('LANDING_CURRENCY_CHOICE')}>
      {SAMPLE_CURRENCIES.map((currency) => (
        <button key={currency} type="button" aria-pressed={currency === value} onClick={() => onChange(currency)}>
          {currency}
        </button>
      ))}
    </div>
  );
}

export default CurrencyChoice;
