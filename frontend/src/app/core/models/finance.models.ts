export type TransactionType = 'CREDIT' | 'DEBIT';
export type TransactionFilterType = 'ALL' | 'CREDIT' | 'DEBIT';
export type BudgetStatus = 'ON_TRACK' | 'WARNING' | 'EXCEEDED';

export interface Account {
  id: number;
  name: string;
  remainingBalance: number;
  createdAt: string;
}

export interface AccountRequest {
  name: string;
  openingBalance?: number | null;
}

export interface AccountSummary {
  accountId: number;
  accountName: string;
  month: string;
  remainingBalance: number;
  creditedThisMonth: number;
  debitedThisMonth: number;
}

export interface CreateTransactionRequest {
  type: TransactionType;
  amount: number;
  categoryId?: number | null;
  note?: string | null;
  date: string;
}

export interface UpdateTransactionRequest {
  amount: number;
  categoryId?: number | null;
  note?: string | null;
  date: string;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface TotalsResponse {
  totalCredited: number;
  totalDebited: number;
  difference: number;
  creditCount: number;
  debitCount: number;
  totalCount: number;
}

export interface MonthlyChartPoint {
  month: string;
  label: string;
  credited: number;
  debited: number;
}

export interface CategorySlice {
  categoryId: number;
  categoryName: string;
  amount: number;
  percentage: number;
}

export interface CategoryChartResponse {
  accountId: number;
  month: string;
  totalSpent: number;
  categories: CategorySlice[];
}

export interface Budget {
  id: number;
  accountId: number;
  categoryId: number;
  categoryName: string;
  month: string;
  budgetAmount: number;
  spentAmount: number;
  remainingAmount: number;
  percentage: number;
  status: BudgetStatus;
}

export interface BudgetRequest {
  categoryId: number;
  month: string;
  amount: number;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  custom: boolean;
}

export interface Transaction {
  id: number;
  accountId: number;
  type: TransactionType;
  amount: number;
  categoryId: number | null;
  categoryName: string | null;
  note: string | null;
  date: string;
  createdAt: string;
  transfer: boolean;
}

export interface TransferRequest {
  fromAccountId: number;
  toAccountId: number;
  amount: number;
  note?: string | null;
  date: string;
}

export interface TransferResponse {
  transferGroupId: string;
  fromAccountId: number;
  fromAccountName: string;
  toAccountId: number;
  toAccountName: string;
  amount: number;
  date: string;
  note: string | null;
}

export type RecurrenceFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface RecurringTransaction {
  id: number;
  accountId: number;
  accountName: string;
  type: TransactionType;
  amount: number;
  categoryId: number | null;
  categoryName: string | null;
  note: string | null;
  frequency: RecurrenceFrequency;
  nextRunDate: string;
  endDate: string | null;
  active: boolean;
}

export interface RecurringRequest {
  accountId: number;
  type: TransactionType;
  amount: number;
  categoryId?: number | null;
  note?: string | null;
  frequency: RecurrenceFrequency;
  nextRunDate: string;
  endDate?: string | null;
}