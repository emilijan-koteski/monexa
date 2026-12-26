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

const FALLBACK_FONTS = 'Roboto, Helvetica, Arial, sans-serif';
const LATIN_FONTS = `'Tilt Neon', 'Nunito Variable', ${FALLBACK_FONTS}`;
const CYRILLIC_FONTS = `'Nunito Variable', ${FALLBACK_FONTS}`;

const PHONE = '@media (max-width: 599px)';
const BROWSER_ROOT_PX = 16;
const PHONE_ROOT_PX = 13;
const phoneRem = (px: number) => `${px / PHONE_ROOT_PX}rem`;

const IPHONE = '@supports (-webkit-touch-callout: none)';
const IPHONE_FOCUS_ZOOM_LIMIT = '16px';

const PHONE_CARD_PADDING = '10px 12px';
const PHONE_BUTTON_HEIGHT = 36;
const PHONE_ACTION_ICON = 14;
const PHONE_TRAILING_ICON = 11;
const PHONE_TAG_HEIGHT = 20;

const PHONE_FIELD_TEXT = phoneRem(14);
const PHONE_FIELD_LINE = phoneRem(20);
const PHONE_FIELD_PADDING = 12;
const PHONE_FIELD_ICON = phoneRem(16);
const AUTOCOMPLETE_INPUT_PADDING = 7.5;
const phoneFieldText = { [PHONE]: { fontSize: PHONE_FIELD_TEXT, lineHeight: PHONE_FIELD_LINE } };
const phoneFieldPadding = { [PHONE]: { paddingTop: PHONE_FIELD_PADDING, paddingBottom: PHONE_FIELD_PADDING } };
const typedTextWithoutZoom = {
  [IPHONE]: {
    fontSize: `max(1em, ${IPHONE_FOCUS_ZOOM_LIMIT})`,
    '&::placeholder': { [PHONE]: { fontSize: PHONE_FIELD_TEXT } },
  },
};

const TOUCH_TARGET = 44;
const LIST_HEIGHT_ABOVE_KEYBOARD = '25vh';
const GROUPED_BORDER_OVERLAP = 1;

const onHover = <Styles extends object>(styles: Styles) => ({
  '@media (hover: hover)': { '&:hover': styles },
});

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
    ...onHover({ backgroundColor: hover }),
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
  rest: alpha('#ffffff', 0.1),
  subtle: `1px solid ${alpha('#ffffff', 0.1)}`,
  control: alpha('#ffffff', 0.2),
  hover: alpha('#ffffff', 0.3),
};

const hoverFill = alpha('#ffffff', 0.05);

const shadows = {
  floating: '0 8px 24px rgba(0, 0, 0, 0.4)',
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
    fontFamily: 'var(--app-font)',
    h4: { [PHONE]: { fontSize: '1.25rem', lineHeight: 1.3 } },
    h5: { [PHONE]: { fontSize: '1.25rem', lineHeight: 1.3 } },
    h6: { [PHONE]: { fontSize: '1.125rem', lineHeight: 1.35 } },
    body1: { [PHONE]: { lineHeight: 1.4 } },
    body2: { [PHONE]: { lineHeight: 1.4, letterSpacing: '0.01em' } },
    caption: { [PHONE]: { lineHeight: 1.4, letterSpacing: '0.02em' } },
    overline: { fontWeight: 600, letterSpacing: '0.1em', [PHONE]: { lineHeight: 1.5 } },
    button: { [PHONE]: { lineHeight: 1.4, letterSpacing: '0.01em' } },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          '--app-font': LATIN_FONTS,
          '&:lang(mk)': { '--app-font': CYRILLIC_FONTS },
          [PHONE]: { fontSize: `${(PHONE_ROOT_PX / BROWSER_ROOT_PX) * 100}%` },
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
          ...onHover({ '& .MuiCardActionArea-focusHighlight': { opacity: 0 } }),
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
          borderColor: borders.control,
          ...onHover({ borderColor: borders.hover, backgroundColor: hoverFill }),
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
        thumb: { boxShadow: 'none' },
        switchBase: { '&.Mui-focusVisible': insetFocusRing },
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
        sizeSmall: {
          [PHONE]: { height: PHONE_TAG_HEIGHT, fontSize: '0.75rem', letterSpacing: '0.02em' },
        },
        labelSmall: {
          [PHONE]: { paddingLeft: 7, paddingRight: 7 },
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
          '&, &:hover, &:active, &.Mui-focusVisible': { boxShadow: shadows.floating },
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
          boxShadow: 'none',
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: { boxShadow: shadows.floating },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundImage: 'none',
          backgroundColor: palette.background.paper,
          border: borders.subtle,
          borderRadius: borderRadius.lg,
          boxShadow: shadows.floating,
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
          [PHONE]: { fontSize: '1.25rem', padding: '12px 16px 10px' },
        },
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        root: {
          padding: '16px 24px',
          [PHONE]: { padding: '8px 16px 10px' },
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: '16px 24px 20px',
          gap: '0.5rem',
          [PHONE]: { padding: '8px 16px 12px' },
        },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        root: phoneFieldText,
        input: {
          [PHONE]: { height: PHONE_FIELD_LINE },
          ...typedTextWithoutZoom,
        },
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
            borderColor: borders.control,
          },
          ...onHover({ '& .MuiOutlinedInput-notchedOutline': { borderColor: borders.hover } }),
          '&.Mui-disabled .MuiOutlinedInput-notchedOutline': {
            borderColor: borders.rest,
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
          ...phoneFieldText,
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
              style: {
                ...onTouch({ transform: 'translate(14px, 11px) scale(1)' }),
                [PHONE]: { transform: `translate(14px, ${PHONE_FIELD_PADDING}px) scale(1)` },
              },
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
          [PHONE]: {
            fontSize: PHONE_FIELD_TEXT,
            '& .MuiIconButton-root, & .MuiSvgIcon-root': { fontSize: PHONE_FIELD_ICON },
          },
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
        select: {
          [PHONE]: { '&.MuiSelect-outlined': { minHeight: PHONE_FIELD_LINE } },
        },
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
          boxShadow: shadows.floating,
        },
        listbox: onTouch({ maxHeight: LIST_HEIGHT_ABOVE_KEYBOARD }),
        option: {
          [PHONE]: { '&.MuiAutocomplete-option': { minHeight: TOUCH_TARGET, paddingLeft: 14 } },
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
          [PHONE]: { minHeight: TOUCH_TARGET, paddingLeft: 14, paddingRight: 14 },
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
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          ...onTouch({ minHeight: TOUCH_TARGET }),
          [PHONE]: {
            minHeight: PHONE_BUTTON_HEIGHT,
            fontSize: '0.875rem',
            '&::after': expandedTouchArea,
          },
          variants: [
            containedFill('primary', fills.primary, fills.primaryHover),
            containedFill('error', fills.error, fills.errorHover),
          ],
        },
        startIcon: {
          [PHONE]: {
            marginLeft: 0,
            marginRight: 6,
            '& > *:nth-of-type(1)': { fontSize: PHONE_ACTION_ICON },
          },
        },
        endIcon: {
          [PHONE]: {
            marginRight: 0,
            marginLeft: 6,
            '& > *:nth-of-type(1)': { fontSize: PHONE_TRAILING_ICON },
          },
        },
        text: {
          color: palette.text.secondary,
          textTransform: 'none',
        },
        outlined: {
          color: palette.text.secondary,
          borderColor: borders.control,
          textTransform: 'none',
          padding: '0.5rem 1rem',
          [PHONE]: { padding: '4px 12px' },
          borderRadius: borderRadius.sm,
          ...onHover({ borderColor: borders.hover, backgroundColor: hoverFill }),
        },
        contained: {
          textTransform: 'none',
          padding: '0.5rem 1rem',
          [PHONE]: { padding: '4px 12px' },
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
          boxShadow: shadows.floating,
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
          variants: [
            {
              props: { size: 'medium' },
              style: { [PHONE]: { fontSize: '1.25rem' } },
            },
            {
              props: { size: 'large' },
              style: {
                [PHONE]: {
                  width: PHONE_BUTTON_HEIGHT,
                  height: PHONE_BUTTON_HEIGHT,
                  padding: 0,
                  '& > svg': { fontSize: PHONE_ACTION_ICON },
                },
              },
            },
          ],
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
            '& .clearButton': { marginRight: 12 },
          }),
          '& .MuiPickersOutlinedInput-notchedOutline': {
            borderColor: borders.control,
          },
          ...onHover({
            '&:not(.Mui-focused, .Mui-error, .Mui-disabled) .MuiPickersOutlinedInput-notchedOutline': {
              borderColor: borders.hover,
            },
          }),
          '&.Mui-disabled .MuiPickersOutlinedInput-notchedOutline': {
            borderColor: borders.rest,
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
          ...phoneFieldText,
          backgroundColor: alpha('#ffffff', 0.05),
          borderRadius: borderRadius.md,
          '& .MuiPickersInputBase-sectionsContainer': typedTextWithoutZoom,
          '& .MuiPickersSectionList-root span': { [PHONE]: { lineHeight: PHONE_FIELD_LINE } },
          '&:not(.MuiPickersInputBase-inputSizeSmall) .MuiPickersInputBase-sectionsContainer': phoneFieldPadding,
        },
      },
    },
    MuiPickerPopper: {
      styleOverrides: {
        paper: {
          boxShadow: shadows.floating,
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
