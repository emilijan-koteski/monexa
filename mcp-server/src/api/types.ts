export type Currency = "MKD" | "EUR" | "USD" | "AUD" | "CHF" | "GBP" | "HUF" | "RSD";
export type Language = "EN" | "MK";
export type CategoryType = "INCOME" | "EXPENSE";
export type Frequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

/** Timestamps are RFC 3339 strings as serialized by the Go backend. */
export type Timestamp = string;

export interface User {
  id: number;
  createdAt: Timestamp;
  updatedAt: Timestamp | null;
  ppid: string;
  email: string;
  name: string;
}

export interface Setting {
  id: number;
  userId: number;
  language: Language;
  currency: Currency;
}

export interface Category {
  id: number;
  userId: number;
  name: string;
  type: CategoryType;
  description: string | null;
  color: string | null;
}

export interface PaymentMethod {
  id: number;
  userId: number;
  name: string;
}

export interface FinancialRecord {
  id: number;
  createdAt: Timestamp;
  updatedAt: Timestamp | null;
  userId: number;
  categoryId: number;
  paymentMethodId: number;
  amount: number;
  currency: Currency;
  description: string | null;
  place?: string | null;
  date: Timestamp;
  recurringExpenseId: number | null;
  groupId?: number | null;
  groupExpenseShareId?: number | null;
}

export interface RecurringExpense {
  id: number;
  createdAt: Timestamp;
  updatedAt: Timestamp | null;
  userId: number;
  categoryId: number;
  paymentMethodId: number;
  amount: number;
  currency: Currency;
  description: string | null;
  place?: string | null;
  frequency: Frequency;
  startDate: Timestamp;
  endDate: Timestamp | null;
  isActive: boolean;
  nextRunDate: Timestamp;
  lastGeneratedAt: Timestamp | null;
}

export interface TrendReport {
  id: number;
  userId: number;
  createdAt: Timestamp;
  updatedAt: Timestamp | null;
  title: string | null;
  description: string | null;
  color: string | null;
  categories: Category[];
}

export interface MonthlyDataPoint {
  month: number;
  amount: number;
}

export interface TrendReportMonthlyData {
  data: MonthlyDataPoint[];
  currency: Currency;
  year: number;
}

export interface MonthlyDetailItem {
  label: string;
  categoryName: string;
  categoryId: number;
  amount: number;
  isUngrouped: boolean;
}

export interface MonthlyDetailGroup {
  month: number;
  items: MonthlyDetailItem[];
}

export interface TrendReportMonthlyDetails {
  data: MonthlyDetailGroup[];
  currency: Currency;
  year: number;
}

export interface CategoryStatItem {
  categoryId: number;
  categoryName: string;
  categoryType: CategoryType;
  color: string | null;
  recordCount: number;
  totalAmount: number;
}

export interface CategoryStatistics {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  currency: Currency;
  categories: CategoryStatItem[];
}

export interface PlaceStatItem {
  place: string;
  recordCount: number;
  totalAmount: number;
}

export interface PlaceStatistics {
  currency: Currency;
  totalAmount: number;
  places: PlaceStatItem[];
  withoutPlace: Omit<PlaceStatItem, "place">;
}

export interface RecordSummary {
  amount: number;
  currency: Currency;
}

export type BudgetPeriodType = "WEEKLY" | "MONTHLY" | "YEARLY";
export type BudgetStatus = "OK" | "LOW" | "OVER";
export type ChallengePeriodType = Exclude<BudgetPeriodType, "YEARLY">;
export type ChallengeStatus = "OK" | "REACHED" | "OVER";

/** A calendar day as YYYY-MM-DD. */
export type Day = string;

export interface BudgetPeriodTotals {
  periodStart: Day;
  periodEnd: Day;
  limit: number;
  spent: number;
  left: number;
  percentLeft: number;
  status: BudgetStatus;
}

export interface Budget {
  id: number;
  name: string | null;
  allCategories: boolean;
  categoryIds: number[];
  period: BudgetPeriodType;
  currency: Currency;
  current: BudgetPeriodTotals & {
    daysLeft: number;
    spentToday: number;
    dailyAllowance: number | null;
    allowanceFromTomorrow: boolean;
  };
}

export interface BudgetDetails extends Budget {
  selected: BudgetPeriodTotals & {
    series: { date: Day; spent: number }[];
    categories: { categoryId: number; spent: number }[];
  };
  history: BudgetPeriodTotals[];
}

export interface BudgetSuggestion {
  periods: { periodStart: Day; spent: number }[];
  average: number | null;
}

export interface ChallengePeriodCount {
  periodStart: Day;
  periodEnd: Day;
  count: number;
  limit: number | null;
  left: number | null;
  status: ChallengeStatus | null;
}

export interface Challenge {
  id: number;
  categoryId: number;
  period: ChallengePeriodType;
  reminders: boolean;
  current: ChallengePeriodCount & { daysLeft: number };
}

export interface ChallengeDetails extends Challenge {
  startedOn: Day;
  history: ChallengePeriodCount[];
  results: { finished: number; kept: number };
}
