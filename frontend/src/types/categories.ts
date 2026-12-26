import type { CategoryType } from '../enums/CategoryType';
import type { CategoryView } from '../enums/CategoryView';
import type { FilterPeriod } from '../enums/FilterPeriod';
import type { PeriodDays } from './periods';
import type { CategoryStatItem } from './responses';

/** What the Categories page shows; without days it covers all records. */
export interface CategoryFilters {
  view: CategoryView;
  period: FilterPeriod;
  days: PeriodDays | null;
  paymentMethodIds: number[];
  search: string;
  place: string;
  excludedIds: number[];
}

/** The categories of one type, all of them and only those that the user did not exclude. */
export interface CategorySection {
  type: CategoryType;
  categories: CategoryStatItem[];
  included: CategoryStatItem[];
  fullTotal: number;
  total: number;
}
