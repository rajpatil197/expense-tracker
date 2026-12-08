export type TransactionType = 'CREDIT' | 'DEBIT';
export type TransactionFilterType = 'ALL' | 'CREDIT' | 'DEBIT';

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

export interface Category {
  id: number;
  name: string;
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