import '../../styles/add-option.scss';
import type { Ref } from 'react';
import { MenuItem, TextField } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import type { PaymentMethod } from '../../types/models';

const ADD_NEW = 'ADD_NEW';

interface PaymentMethodFieldProps {
  paymentMethods: PaymentMethod[];
  value: number;
  onChange: (paymentMethodId: number) => void;
  onAdd: () => void;
  inputRef?: Ref<HTMLInputElement>;
  error?: string;
}

/** Choice of a payment method, with a last option that adds a new one. Choosing the current one again also counts as a choice. */
const PaymentMethodField = ({ paymentMethods, value, onChange, onAdd, inputRef, error }: PaymentMethodFieldProps) => {
  const { t } = useTranslation();

  return (
    <TextField
      select
      fullWidth
      inputRef={inputRef}
      label={t('PAYMENT_METHOD')}
      value={value || ''}
      onChange={({ target }) => (target.value === ADD_NEW ? onAdd() : onChange(Number(target.value)))}
      error={!!error}
      helperText={error && t(error)}
    >
      {paymentMethods.map(({ id, name }) => (
        <MenuItem key={id} value={id} onClick={id === value ? () => onChange(id) : undefined}>{name}</MenuItem>
      ))}
      <MenuItem value={ADD_NEW} className="add-option">
        <FontAwesomeIcon icon={faPlus} />
        {t('ADD_NEW_PAYMENT_METHOD')}
      </MenuItem>
    </TextField>
  );
};

export default PaymentMethodField;
