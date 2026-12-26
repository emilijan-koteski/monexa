import type { FinancialRecord } from './models';
import { CategoryType } from '../enums/CategoryType.ts';

// Generic API Response Wrapper
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// Authentication Response
export interface AuthResponse {
  sessionId: string;
  accessToken: string;
  refreshToken: string;
}

// Record Responses
export interface RecordSummary {
  amount: number;
  currency: string;
}

export interface RecordGroup {
  date: string;
  formattedDate: string;
  records: FinancialRecord[];
}

// Category Responses
export interface CategoryStatItem {
  categoryId: number;
  categoryName: string;
  categoryType: CategoryType;
  color?: string;
  recordCount: number;
  totalAmount: number;
  wantCount: number;
  wantAmount: number;
}

export interface CategoryStatistics {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  currency: string;
  categories: CategoryStatItem[];
}

// Trend Report Responses
export interface MonthlyDataPoint {
  month: number;
  amount: number;
}

export interface TrendReportMonthlyData {
  data: MonthlyDataPoint[];
  currency: string;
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
  currency: string;
  year: number;
}

export interface OAuthRedirectResponse {
  redirectUrl: string;
}
