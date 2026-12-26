import type { ChangeEvent, FocusEvent } from 'react';
import { TextField, type TextFieldProps } from '@mui/material';
import { readAmountInput, trimAmount } from '../../utils/amount';

type AmountFieldProps = Omit<TextFieldProps, 'value' | 'onChange'> & {
  value: string;
  onChange: (value: string) => void;
};

/** Amount input that keeps thousands separators, takes a comma or a dot before the two decimals and selects everything on focus. */
function AmountField({ value, onChange, onBlur, slotProps, 'aria-label': ariaLabel, ...rest }: AmountFieldProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const amount = readAmountInput(value, event.target.value);
    if (amount !== null) {
      onChange(amount);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const trimmed = trimAmount(event.target.value);
    if (trimmed !== value) {
      onChange(trimmed);
    }
    onBlur?.(event);
  };

  return (
    <TextField
      {...rest}
      value={value}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={(event) => event.target.select()}
      slotProps={{ ...slotProps, htmlInput: { inputMode: 'decimal', autoComplete: 'off', 'aria-label': ariaLabel } }}
    />
  );
}

export default AmountField;
