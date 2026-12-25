import { createTheme, alpha } from '@mui/material/styles';
import '@mui/x-date-pickers/themeAugmentation';

const palette = {
  primary: {
    main: '#e63573',
    light: '#ef5c8c',
    dark: '#ca1f58',
    contrastText: '#ffffff',
  },
  secondary: {
    main: '#6669ff',
    light: '#8689ff',
    dark: '#4447e5',
    contrastText: '#ffffff',
  },
  success: {
    main: '#93e700',
    light: '#a9f126',
    dark: '#76c300',
    contrastText: '#000000',
  },
  error: {
    main: '#e53c38',
    light: '#eb605d',
    dark: '#c12824',
    contrastText: '#ffffff',
  },
  warning: {
    main: '#f3e600',
    light: '#f5ed33',
    dark: '#d9cf00',
    contrastText: '#000000',
  },
  info: {
    main: '#55ead4',
    light: '#7aeede',
    dark: '#3ad1bc',
    contrastText: '#000000',
  },
  background: {
    default: '#1b143d',
    paper: '#251e4e',
  },
  text: {
    primary: '#ffffff',
    secondary: '#a8abdc',
  },
};

const fills = {
  primary: '#d0275f',
  primaryHover: '#b81f52',
  secondary: '#5558ff',
  error: '#cf1f1b',
  errorHover: '#b01a17',
};

const accents = {
  link: '#999bff',
  errorText: '#ff6b67',
};

const focusRing = {
  outline: `2px solid ${accents.link}`,
  outlineOffset: '2px',
};

const insetFocusRing = {
  outline: `2px solid ${palette.text.primary}`,
  outlineOffset: '-2px',
};

const PHONE = '@media (max-width: 599px)';
const PHONE_ROOT_SIZE = '81.25%';

const IPHONE_FOCUS_ZOOM_LIMIT = '16px';
const fieldText = { fontSize: `max(1rem, ${IPHONE_FOCUS_ZOOM_LIMIT})` };

const PHONE_CARD_PADDING = '12px 14px';
const PHONE_FIELD_PADDING = 12.5;
const AUTOCOMPLETE_INPUT_PADDING = 7.5;
const phoneFieldPadding = { [PHONE]: { paddingTop: PHONE_FIELD_PADDING, paddingBottom: PHONE_FIELD_PADDING } };

const TOUCH_TARGET = 44;
const GROUPED_BORDER_OVERLAP = 1;

const onTouch = <Styles extends object>(styles: Styles) => ({ '@media (pointer: coarse)': styles });

const expandedTouchArea = {
  position: 'absolute' as const,
  content: '""',
  inset: `min(0px, calc(50% - ${TOUCH_TARGET / 2}px))`,
};

const CALENDAR_WEEKS = 6;
const CALENDAR_CELL = 40;

const calendarCellOnTouch = onTouch({ width: CALENDAR_CELL, height: CALENDAR_CELL });

const plainText = {
  h1: 'p',
  h2: 'p',
  h3: 'p',
  h4: 'p',
  h5: 'p',
  h6: 'p',
  subtitle1: 'p',
  subtitle2: 'p',
};

const containedFill = (color: 'primary' | 'error', background: string, hover: string) => ({
  props: { variant: 'contained' as const, color },
  style: {
    backgroundColor: background,
    '@media (hover: hover)': {
      '&:hover': { backgroundColor: hover },
    },
  },
});

const chipFill = (color: 'primary' | 'secondary' | 'error') => ({
  props: { variant: 'filled' as const, color },
  style: { backgroundColor: fills[color] },
});

const borderRadius = {
  sm: '8px',
  md: '12px',
  lg: '16px',
};

const borders = {
  subtle: `1px solid ${alpha('#ffffff', 0.1)}`,
  hover: alpha('#ffffff', 0.2),
  focus: alpha('#ffffff', 0.3),
};

const shadows = {
  paper: '0 20px 40px rgba(0, 0, 0, 0.3)',
};

const transitions = {
  fast: 'all 0.15s ease',
  normal: 'all 0.3s ease',
};

const theme = createTheme({
  palette: {
    mode: 'dark',
    ...palette,
  },
  typography: {
    fontFamily: '\'Tilt Neon\', Roboto, Helvetica, Arial, sans-serif',
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          [PHONE]: { fontSize: PHONE_ROOT_SIZE },
        },
        body: {
          backgroundColor: palette.background.default,
        },
        'a:focus-visible': focusRing,
      },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': focusRing,
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          ...onTouch({ minHeight: TOUCH_TARGET }),
          '&.Mui-focusVisible': insetFocusRing,
        },
      },
    },
    MuiCardActionArea: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': insetFocusRing,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': insetFocusRing,
        },
      },
    },
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': insetFocusRing,
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          ...onTouch({ minWidth: TOUCH_TARGET + GROUPED_BORDER_OVERLAP }),
          '&.Mui-focusVisible': insetFocusRing,
          '&::after': onTouch(expandedTouchArea),
        },
      },
    },
    MuiFormControlLabel: {
      styleOverrides: {
        root: onTouch({ minHeight: TOUCH_TARGET }),
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: onTouch({ padding: 10, minWidth: TOUCH_TARGET, minHeight: TOUCH_TARGET }),
      },
    },
    MuiRadio: {
      styleOverrides: {
        root: onTouch({ padding: 10, minWidth: TOUCH_TARGET, minHeight: TOUCH_TARGET }),
      },
    },
    MuiSwitch: {
      styleOverrides: {
        sizeMedium: onTouch({
          height: TOUCH_TARGET,
          padding: '15px 12px',
          '& .MuiSwitch-switchBase': { padding: '12px 9px' },
        }),
      },
    },
    MuiLink: {
      defaultProps: {
        color: accents.link,
      },
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': focusRing,
        },
      },
    },
    MuiTypography: {
      defaultProps: {
        variantMapping: plainText,
      },
      styleOverrides: {
        root: {
          variants: [
            { props: { color: 'error' }, style: { color: accents.errorText } },
          ],
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': insetFocusRing,
          '&.MuiChip-clickable::after': onTouch(expandedTouchArea),
          variants: [chipFill('primary'), chipFill('secondary'), chipFill('error')],
        },
      },
    },
    MuiStepIcon: {
      styleOverrides: {
        root: {
          '&.Mui-active, &.Mui-completed': {
            color: fills.primary,
          },
        },
      },
    },
    MuiFab: {
      styleOverrides: {
        root: {
          variants: [
            { props: { color: 'primary' }, style: { backgroundColor: fills.primary } },
          ],
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          border: 'none',
          boxShadow: 'none',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRadius: 0,
          border: 'none',
          boxShadow: 'none',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          backgroundColor: palette.background.paper,
          border: borders.subtle,
          borderRadius: borderRadius.lg,
          boxShadow: shadows.paper,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundImage: 'none',
          backgroundColor: palette.background.paper,
          border: borders.subtle,
          borderRadius: borderRadius.lg,
        },
        paperFullScreen: {
          border: 'none',
          borderRadius: 0,
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          color: palette.text.primary,
          fontSize: '1.5rem',
          fontWeight: 600,
          padding: '20px 24px 16px',
          [PHONE]: { fontSize: '1.25rem', padding: '14px 16px 10px' },
        },
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        root: {
          padding: '16px 24px',
          [PHONE]: { padding: '8px 16px 12px' },
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: '16px 24px 20px',
          gap: '0.5rem',
          [PHONE]: { padding: '10px 16px 14px' },
        },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        root: fieldText,
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        input: {
          variants: [
            {
              props: ({ ownerState }) => ownerState.size !== 'small' && !ownerState.multiline,
              style: phoneFieldPadding,
            },
          ],
        },
        root: {
          backgroundColor: alpha('#ffffff', 0.05),
          borderRadius: borderRadius.md,
          color: palette.text.primary,
          ...onTouch({ minHeight: TOUCH_TARGET }),
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: borders.hover,
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: borders.focus,
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: palette.secondary.main,
            borderWidth: '2px',
          },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': {
            borderColor: palette.error.main,
          },
          '&.Mui-error.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: palette.error.main,
            borderWidth: '2px',
          },
          variants: [
            {
              props: ({ ownerState }) => ownerState.size !== 'small' && !!ownerState.multiline,
              style: phoneFieldPadding,
            },
          ],
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          ...fieldText,
          color: palette.text.secondary,
          '&.Mui-focused': {
            color: accents.link,
          },
          '&.Mui-error': {
            color: accents.errorText,
          },
          variants: [
            {
              props: { variant: 'outlined', size: 'small', shrink: false },
              style: onTouch({ transform: 'translate(14px, 11px) scale(1)' }),
            },
            {
              props: ({ ownerState }) =>
                ownerState.variant === 'outlined' && ownerState.size !== 'small' && !ownerState.shrink,
              style: { [PHONE]: { transform: `translate(14px, ${PHONE_FIELD_PADDING}px) scale(1)` } },
            },
          ],
        },
      },
    },
    MuiInputAdornment: {
      styleOverrides: {
        root: {
          color: palette.text.secondary,
        },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: {
          marginLeft: '4px',
          marginTop: '6px',
          '&.Mui-error': {
            color: accents.errorText,
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        icon: {
          color: palette.text.secondary,
        },
      },
    },
    MuiAutocomplete: {
      styleOverrides: {
        inputRoot: {
          '&.MuiOutlinedInput-root:not(.MuiInputBase-sizeSmall)': {
            [PHONE]: {
              paddingTop: PHONE_FIELD_PADDING - AUTOCOMPLETE_INPUT_PADDING,
              paddingBottom: PHONE_FIELD_PADDING - AUTOCOMPLETE_INPUT_PADDING,
            },
          },
        },
        popupIndicator: {
          color: palette.text.secondary,
        },
        clearIndicator: {
          color: palette.text.secondary,
        },
        paper: {
          borderRadius: borderRadius.sm,
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          backgroundColor: palette.background.paper,
          border: borders.subtle,
          borderRadius: borderRadius.sm,
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          color: palette.text.primary,
          '&.Mui-focusVisible': insetFocusRing,
          '&:hover': {
            backgroundColor: alpha(palette.primary.main, 0.1),
          },
          '&.Mui-selected': {
            backgroundColor: alpha(palette.primary.main, 0.2),
            '&:hover': {
              backgroundColor: alpha(palette.primary.main, 0.3),
            },
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          ...onTouch({ minHeight: TOUCH_TARGET }),
          variants: [
            containedFill('primary', fills.primary, fills.primaryHover),
            containedFill('error', fills.error, fills.errorHover),
          ],
        },
        text: {
          color: palette.text.secondary,
          textTransform: 'none',
        },
        outlined: {
          color: palette.text.secondary,
          borderColor: alpha('#ffffff', 0.1),
          textTransform: 'none',
          padding: '0.5rem 1rem',
          borderRadius: borderRadius.sm,
          '&:hover': {
            borderColor: borders.focus,
            backgroundColor: alpha('#ffffff', 0.05),
          },
        },
        contained: {
          textTransform: 'none',
          padding: '0.5rem 1rem',
          borderRadius: borderRadius.sm,
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: palette.background.paper,
          border: borders.subtle,
          color: palette.text.primary,
          fontSize: '0.875rem',
          borderRadius: borderRadius.sm,
          padding: '8px 12px',
        },
        arrow: {
          color: palette.background.paper,
          '&::before': {
            border: borders.subtle,
          },
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: 16,
          '&:last-child': {
            paddingBottom: 16,
          },
          [PHONE]: { '&, &:last-child': { padding: PHONE_CARD_PADDING } },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: borderRadius.sm,
          transition: transitions.fast,
          '&::after': onTouch(expandedTouchArea),
        },
        colorPrimary: {
          color: palette.primary.main,
          backgroundColor: alpha(palette.primary.main, 0.1),
          '&:hover': {
            backgroundColor: alpha(palette.primary.main, 0.2),
            color: palette.primary.light,
          },
        },
        colorSecondary: {
          color: palette.secondary.main,
          backgroundColor: alpha(palette.secondary.main, 0.1),
          '&:hover': {
            backgroundColor: alpha(palette.secondary.main, 0.2),
            color: palette.secondary.light,
          },
        },
        colorError: {
          color: palette.error.main,
          backgroundColor: alpha(palette.error.main, 0.1),
          '&:hover': {
            backgroundColor: alpha(palette.error.main, 0.2),
            color: palette.error.light,
          },
        },
        colorSuccess: {
          color: palette.success.main,
          backgroundColor: alpha(palette.success.main, 0.1),
          '&:hover': {
            backgroundColor: alpha(palette.success.main, 0.2),
            color: palette.success.light,
          },
        },
        colorWarning: {
          color: palette.warning.main,
          backgroundColor: alpha(palette.warning.main, 0.1),
          '&:hover': {
            backgroundColor: alpha(palette.warning.main, 0.2),
            color: palette.warning.light,
          },
        },
        colorInfo: {
          color: palette.info.main,
          backgroundColor: alpha(palette.info.main, 0.1),
          '&:hover': {
            backgroundColor: alpha(palette.info.main, 0.2),
            color: palette.info.light,
          },
        },
      },
    },
    MuiPickersOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: alpha('#ffffff', 0.05),
          borderRadius: borderRadius.md,
          ...onTouch({
            minHeight: TOUCH_TARGET,
            '& .clearButton': { marginRight: 10 },
          }),
          '& .MuiPickersOutlinedInput-notchedOutline': {
            borderColor: borders.hover,
          },
          '&:hover:not(.Mui-focused) .MuiPickersOutlinedInput-notchedOutline': {
            borderColor: borders.focus,
          },
          '&.Mui-focused .MuiPickersOutlinedInput-notchedOutline': {
            borderColor: `${palette.secondary.main} !important`,
            borderWidth: '2px',
          },
        },
      },
    },
    MuiPickersInputBase: {
      styleOverrides: {
        root: {
          ...fieldText,
          backgroundColor: alpha('#ffffff', 0.05),
          borderRadius: borderRadius.md,
          '&:not(.MuiPickersInputBase-inputSizeSmall) .MuiPickersInputBase-sectionsContainer': phoneFieldPadding,
        },
      },
    },
    MuiPickerPopper: {
      styleOverrides: {
        paper: {
          backgroundColor: palette.background.paper,
          border: borders.subtle,
          borderRadius: borderRadius.md,
        },
      },
    },
    MuiDateCalendar: {
      styleOverrides: {
        root: {
          backgroundColor: 'transparent',
        },
      },
    },
    MuiPickersCalendarHeader: {
      styleOverrides: {
        root: {
          color: palette.text.primary,
        },
        labelContainer: onTouch({ minHeight: TOUCH_TARGET }),
        label: {
          color: palette.text.primary,
        },
        switchViewButton: {
          color: palette.text.secondary,
          '&:hover': {
            backgroundColor: alpha(palette.primary.main, 0.1),
          },
        },
      },
    },
    MuiPickersArrowSwitcher: {
      styleOverrides: {
        button: {
          color: palette.text.secondary,
          ...onTouch({ minWidth: TOUCH_TARGET, minHeight: TOUCH_TARGET }),
          '&:hover': {
            backgroundColor: alpha(palette.primary.main, 0.1),
          },
        },
      },
    },
    MuiDayCalendar: {
      styleOverrides: {
        weekDayLabel: {
          color: palette.text.secondary,
          ...calendarCellOnTouch,
        },
        weekContainer: onTouch({ margin: `${TOUCH_TARGET - CALENDAR_CELL}px 0` }),
        slideTransition: onTouch({ minHeight: CALENDAR_WEEKS * TOUCH_TARGET }),
      },
    },
    MuiPickersDay: {
      styleOverrides: {
        root: {
          color: palette.text.primary,
          ...calendarCellOnTouch,
          '&::after': onTouch(expandedTouchArea),
          '&:hover': {
            backgroundColor: alpha(palette.primary.main, 0.1),
          },
          '&.Mui-selected': {
            backgroundColor: fills.primary,
            color: palette.primary.contrastText,
            '&:hover': {
              backgroundColor: palette.primary.dark,
            },
          },
          '&.MuiPickersDay-today': {
            borderColor: palette.secondary.main,
          },
        },
      },
    },
    MuiYearCalendar: {
      styleOverrides: {
        button: {
          color: palette.text.primary,
          '&:hover': {
            backgroundColor: alpha(palette.primary.main, 0.1),
          },
          '&.Mui-selected': {
            backgroundColor: fills.primary,
            color: palette.primary.contrastText,
          },
        },
      },
    },
    MuiMonthCalendar: {
      styleOverrides: {
        button: {
          color: palette.text.primary,
          '&:hover': {
            backgroundColor: alpha(palette.primary.main, 0.1),
          },
          '&.Mui-selected': {
            backgroundColor: fills.primary,
            color: palette.primary.contrastText,
          },
        },
      },
    },
  },
});

export default theme;
