import { useMemo } from 'react';
import { alpha, useMediaQuery, useTheme } from '@mui/material';

const AXIS_FONT_SIZE = 11;
const PHONE_AXIS_FONT_SIZE = 10;
const MAX_VALUE_LINES = 5;

/** Chart.js settings for tooltips and axes in the look of the app. */
export function useChartStyle() {
  const theme = useTheme();
  const fontSize = useMediaQuery(theme.breakpoints.down('sm')) ? PHONE_AXIS_FONT_SIZE : AXIS_FONT_SIZE;

  return useMemo(() => {
    const lineColor = theme.palette.common.white;
    const ticks = { color: theme.palette.text.secondary, font: { size: fontSize } };

    return {
      tooltip: {
        backgroundColor: theme.palette.background.paper,
        titleColor: theme.palette.text.primary,
        bodyColor: theme.palette.text.primary,
        borderColor: alpha(lineColor, 0.1),
        borderWidth: 1,
        padding: { top: 8, bottom: 8, left: 12, right: 12 },
        cornerRadius: 8,
        displayColors: false,
      },
      labelAxis: { grid: { display: false }, border: { display: false }, ticks: { ...ticks, maxRotation: 0 } },
      valueAxis: { grid: { color: alpha(lineColor, 0.05) }, border: { display: false }, ticks: { ...ticks, maxTicksLimit: MAX_VALUE_LINES } },
    };
  }, [fontSize, theme]);
}
