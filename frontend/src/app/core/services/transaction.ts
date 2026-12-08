import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  Category,
  CreateTransactionRequest,
  MonthlyChartPoint,
  PagedResponse,
  TotalsResponse,
  Transaction,
  TransactionFilterType,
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

  listTransactions(accountId: number, month: string | null, type: TransactionFilterType, page = 0, size = 20) {
    let params = new HttpParams().set('type', type).set('page', page).set('size', size);
    if (month) params = params.set('month', month);
    return this.http.get<PagedResponse<Transaction>>(`${this.apiUrl}/accounts/${accountId}/transactions`, { params });
  }

  getTotals(accountId: number, month: string | null, type: TransactionFilterType) {
    let params = new HttpParams().set('type', type);
    if (month) params = params.set('month', month);
    return this.http.get<TotalsResponse>(`${this.apiUrl}/accounts/${accountId}/transactions/totals`, { params });
  }

  getChart(accountId: number, month: string, months = 6) {
    const params = new HttpParams().set('month', month).set('months', months);
    return this.http.get<MonthlyChartPoint[]>(`${this.apiUrl}/accounts/${accountId}/chart`, { params });
  }
}