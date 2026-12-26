import { BudgetPeriod } from './BudgetPeriod';

export const FilterPeriod = { ...BudgetPeriod, OVERALL: 'OVERALL', CUSTOM: 'CUSTOM' } as const;

export type FilterPeriod = (typeof FilterPeriod)[keyof typeof FilterPeriod];
