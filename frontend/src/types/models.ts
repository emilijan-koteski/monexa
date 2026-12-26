import { CategoryType } from '../enums/CategoryType.ts';
import { Language } from '../enums/Language.ts';
import { Currency } from '../enums/Currency.ts';
import { DocumentType } from '../enums/DocumentType.ts';
import { RecurrenceFrequency } from '../enums/RecurrenceFrequency.ts';
import { OAuthClientKind } from '../enums/OAuthClientKind.ts';

export interface User {
  id: number;
  createdAt: string;
  updatedAt: string;
  ppid: string;
  email: string;
  name: string;
}

export interface FinancialRecord {
  id: number;
  createdAt: string;
  updatedAt: string;
  userId: number;
  categoryId: number;
  paymentMethodId: number;
  amount: string;
  currency: string;
  description?: string;
  place?: string | null;
  date: string;
  isWant: boolean;
  recurringExpenseId?: number | null;
  groupId?: number | null;
  groupExpenseShareId?: number | null;
  groupSyncDetachedAt?: string | null;
}

export interface RecurringExpense {
  id: number;
  createdAt: string;
  updatedAt?: string;
  userId: number;
  categoryId: number;
  paymentMethodId: number;
  amount: number;
  currency: string;
  description?: string;
  place?: string | null;
  frequency: RecurrenceFrequency;
  startDate: string;
  endDate?: string | null;
  isActive: boolean;
  nextRunDate: string;
  lastGeneratedAt?: string | null;
  isWant: boolean;
}

export interface Category {
  id: number;
  userId: number;
  name: string;
  type: CategoryType;
  description?: string;
  color?: string;
}

export interface PaymentMethod {
  id: number;
  userId: number;
  name: string;
}

export interface Setting {
  id: number;
  userId: number;
  language: Language;
  currency: Currency;
}

export interface Session {
  id: number;
  createdAt: string;
  updatedAt: string;
  userId: number;
  refreshToken: string;
  isRevoked: boolean;
  expiresAt: string;
}

export interface TrendReport {
  id: number;
  userId: number;
  title?: string;
  description?: string;
  color?: string;
  categories: Category[];
}

export interface LegalDocument {
  id: number;
  createdAt: string;
  updatedAt: string;
  type: DocumentType;
  version: number;
  title: string;
  titleMk: string;
  content: string;
  contentMk: string;
  effectiveAt: string;
  isActive: boolean;
  requiresReconsent: boolean;
}

export interface PendingDocumentsResponse {
  hasPendingDocuments: boolean;
  pendingDocuments: LegalDocument[];
}

export interface OAuthAuthorization {
  id: string;
  clientId: string;
  clientName: string;
  clientKind: OAuthClientKind;
  clientUri: string | null;
  logoUri: string | null;
  redirectUri: string;
  redirectHost: string;
  scopes: string[];
  expiresAt: string;
}

export interface OAuthGrant {
  id: number;
  clientId: string;
  clientName: string;
  clientKind: OAuthClientKind;
  clientUri: string | null;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
}

export interface AccessToken {
  id: number;
  name: string;
  tokenPrefix: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
}

export interface CreatedAccessToken extends AccessToken {
  token: string;
}
