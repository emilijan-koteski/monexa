import './count-stepper.scss';
import { type KeyboardEvent, type Ref, useId } from 'react';
import { Box, FormHelperText, IconButton, InputBase, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';

interface CountStepperProps {
  inputRef?: Ref<HTMLInputElement>;
  label: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
  decreaseLabel: string;
  increaseLabel: string;
  errorText?: string;
}

const STEP_BY_KEY: Partial<Record<string, number>> = { ArrowUp: 1, ArrowDown: -1 };

const toDigits = (text: string, max: number): string =>
  text.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, String(max).length);

/** Whole number that can be typed or changed one at a time. */
const CountStepper = ({ inputRef, label, unit, value, onChange, min, max, decreaseLabel, increaseLabel, errorText }: CountStepperProps) => {
  const id = useId();
  const count = Number(value);

  const step = (change: number) => onChange(String(Math.min(Math.max(count + change, min), max)));

  const handleKeyDown = (event: KeyboardEvent) => {
    const change = STEP_BY_KEY[event.key];
    if (change) {
      event.preventDefault();
      step(change);
    }
  };

  return (
    <Box className="count-stepper">
      <Typography variant="body2" component="label" htmlFor={id} color="text.secondary">{label}</Typography>
      <Box className={`count-stepper-box ${errorText ? 'error' : ''}`}>
        <IconButton onClick={() => step(-1)} disabled={count <= min} aria-label={decreaseLabel}>
          <FontAwesomeIcon icon={faMinus} />
        </IconButton>
        <Box className="count-stepper-value">
          <InputBase
            id={id}
            inputRef={inputRef}
            value={value}
            onChange={(event) => onChange(toDigits(event.target.value, max))}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            error={!!errorText}
            slotProps={{
              input: {
                inputMode: 'numeric',
                role: 'spinbutton',
                'aria-valuenow': value ? count : undefined,
                'aria-valuemin': min,
                'aria-valuemax': max,
                'aria-describedby': errorText ? `${id}-unit ${id}-error` : `${id}-unit`,
              },
            }}
          />
          <Typography id={`${id}-unit`} variant="body2" color="text.secondary">{unit}</Typography>
        </Box>
        <IconButton onClick={() => step(1)} disabled={count >= max} aria-label={increaseLabel}>
          <FontAwesomeIcon icon={faPlus} />
        </IconButton>
      </Box>
      {errorText && <FormHelperText error id={`${id}-error`}>{errorText}</FormHelperText>}
    </Box>
  );
};

export default CountStepper;
