import './want-switch.scss';
import { useId, type Ref } from 'react';
import { Box, Switch, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import HelpHint from '../help-hint/HelpHint';

interface WantSwitchProps {
  ref?: Ref<HTMLInputElement>;
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  onBlur: () => void;
}

/** Form row that marks an expense as a want. */
const WantSwitch = ({ ref, name, checked, onChange, onBlur }: WantSwitchProps) => {
  const { t } = useTranslation();
  const id = useId();

  return (
    <Box className="want-switch">
      <Typography component="label" htmlFor={id}>{t('WANT_SWITCH')}</Typography>
      <HelpHint about={t('WANT_SWITCH')}>{t('WANT_SWITCH_HELP')}</HelpHint>
      <Switch
        id={id}
        inputRef={ref}
        name={name}
        checked={checked}
        onChange={(_, isOn) => onChange(isOn)}
        onBlur={onBlur}
        color="info"
        edge="end"
      />
    </Box>
  );
};

export default WantSwitch;
