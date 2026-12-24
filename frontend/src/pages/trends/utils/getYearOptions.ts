const YEAR_OPTION_COUNT = 11;

export const getYearOptions = (currentYear: number): number[] =>
  Array.from({ length: YEAR_OPTION_COUNT }, (_, index) => currentYear - index);
