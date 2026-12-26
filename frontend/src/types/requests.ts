import { AccessTokenPermission } from '../enums/AccessTokenPermission.ts';

// Authentication Requests
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  acceptedDocumentIds: number[];
  language?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UpdateUserRequest {
  name: string;
}

// Export Requests
export interface ExportDataRequest {
  format?: string;
  categories?: string[];
  startDate?: string;
  endDate?: string;
}

// Record Requests
export interface RecordRequest {
  categoryId: number;
  paymentMethodId: number;
  amount: number;
  currency: string;
  description?: string;
  place?: string;
  date: string;
  isWant?: boolean;
}

export interface RecordFilter {
  startDate?: string;
  endDate?: string;
  categoryId?: number;
  paymentMethodIds?: number[];
  search?: string;
  place?: string;
  sortBy?: 'date' | 'amount';
  sortOrder?: 'asc' | 'desc';
}

// Recurring Expense Requests
export interface RecurringExpenseRequest {
  categoryId: number;
  paymentMethodId: number;
  amount: number;
  currency: string;
  description?: string;
  place?: string;
  frequency: string;
  startDate: string;
  endDate?: string | null;
  clearEndDate?: boolean;
  isActive?: boolean;
  isWant?: boolean;
}

// Category Requests
export interface CategoryRequest {
  name: string;
  type: string;
  description?: string;
  color?: string;
}

// Trend Report Requests
export interface TrendReportRequest {
  title?: string;
  description?: string;
  color?: string;
  categoryIds: number[];
}

export interface AccessTokenRequest {
  name: string;
  permission: AccessTokenPermission;
  expiresInDays: number;
}
