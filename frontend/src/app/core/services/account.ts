import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Account, AccountRequest, AccountSummary } from '../models/finance.models';

@Injectable({ providedIn: 'root' })
export class AccountService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/accounts`;

  listAccounts() {
    return this.http.get<Account[]>(this.baseUrl);
  }

  createAccount(payload: AccountRequest) {
    return this.http.post<Account>(this.baseUrl, payload);
  }

  renameAccount(id: number, name: string) {
    return this.http.put<Account>(`${this.baseUrl}/${id}`, { name });
  }

  deleteAccount(id: number) {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getSummary(accountId: number, month: string) {
    const params = new HttpParams().set('month', month);
    return this.http.get<AccountSummary>(`${this.baseUrl}/${accountId}/summary`, { params });
  }
}