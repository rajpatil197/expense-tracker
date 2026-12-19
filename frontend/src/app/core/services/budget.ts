import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Budget, BudgetRequest } from '../models/finance.models';

@Injectable({ providedIn: 'root' })
export class BudgetService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  listBudgets(accountId: number, month: string) {
    const params = new HttpParams().set('month', month);
    return this.http.get<Budget[]>(`${this.apiUrl}/accounts/${accountId}/budgets`, { params });
  }

  saveBudget(accountId: number, payload: BudgetRequest) {
    return this.http.put<Budget>(`${this.apiUrl}/accounts/${accountId}/budgets`, payload);
  }

  deleteBudget(budgetId: number) {
    return this.http.delete<void>(`${this.apiUrl}/budgets/${budgetId}`);
  }
}