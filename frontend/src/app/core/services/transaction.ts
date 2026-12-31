import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  Category,
  CategoryChartResponse,
  CreateTransactionRequest,
  MonthlyChartPoint,
  PagedResponse,
  TotalsResponse,
  Transaction,
  TransactionFilterType,
  TransferResponse,
  TransferRequest,
  UpdateTransactionRequest
} from '../models/finance.models';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  listCategories() {
    return this.http.get<Category[]>(`${this.apiUrl}/categories`);
  }

  createTransaction(accountId: number, payload: CreateTransactionRequest) {
    return this.http.post<Transaction>(`${this.apiUrl}/accounts/${accountId}/transactions`, payload);
  }

  updateTransaction(transactionId: number, payload: UpdateTransactionRequest) {
    return this.http.put<Transaction>(`${this.apiUrl}/transactions/${transactionId}`, payload);
  }

  deleteTransaction(transactionId: number) {
    return this.http.delete<void>(`${this.apiUrl}/transactions/${transactionId}`);
  }

  listTransactions(
  accountId: number,
  month: string | null,
  type: TransactionFilterType,
  categoryId: number | null = null,
  q = '',
  page = 0,
  size = 20) {
  let params = this.buildFilterParams(month, type, categoryId, q)
    .set('page', page)
    .set('size', size);
  return this.http.get<PagedResponse<Transaction>>(`${this.apiUrl}/accounts/${accountId}/transactions`, { params });
}

  getTotals(
  accountId: number,
  month: string | null,
  type: TransactionFilterType,
  categoryId: number | null = null,
  q = '') {
  const params = this.buildFilterParams(month, type, categoryId, q);
  return this.http.get<TotalsResponse>(`${this.apiUrl}/accounts/${accountId}/transactions/totals`, { params });
}

  getChart(accountId: number, month: string, months = 6) {
    const params = new HttpParams().set('month', month).set('months', months);
    return this.http.get<MonthlyChartPoint[]>(`${this.apiUrl}/accounts/${accountId}/chart`, { params });
  }

  getCategoryChart(accountId: number, month: string) {
  const params = new HttpParams().set('month', month);
  return this.http.get<CategoryChartResponse>(`${this.apiUrl}/accounts/${accountId}/chart/categories`, { params });
}

createCategory(name: string, description?: string | null) {
  return this.http.post<Category>(`${this.apiUrl}/categories`, { name, description });
}

deleteCategory(categoryId: number) {
  return this.http.delete<void>(`${this.apiUrl}/categories/${categoryId}`);
}

restoreTransaction(transactionId: number) {
  return this.http.post<Transaction>(`${this.apiUrl}/transactions/${transactionId}/restore`, {});
}
createTransfer(payload: TransferRequest) {
  return this.http.post<TransferResponse>(`${this.apiUrl}/transfers`, payload);
}

exportCsv(
  accountId: number,
  month: string | null,
  type: TransactionFilterType,
  categoryId: number | null = null,
  q = '') {
  const params = this.buildFilterParams(month, type, categoryId, q);
  return this.http.get(`${this.apiUrl}/accounts/${accountId}/transactions/export`, {
    params,
    responseType: 'blob'
  });
}

private buildFilterParams(
  month: string | null,
  type: TransactionFilterType,
  categoryId: number | null,
  q: string): HttpParams {
  let params = new HttpParams().set('type', type);
  if (month) params = params.set('month', month);
  if (categoryId !== null) params = params.set('categoryId', categoryId);
  if (q && q.trim()) params = params.set('q', q.trim());
  return params;
}

}