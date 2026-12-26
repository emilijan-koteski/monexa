import { CategoryType } from './CategoryType';

export const CategoryView = { ...CategoryType, ALL: 'ALL' } as const;

export type CategoryView = (typeof CategoryView)[keyof typeof CategoryView];
