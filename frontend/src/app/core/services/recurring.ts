import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { RecurringRequest, RecurringTransaction } from '../models/finance.models';

@Injectable({ providedIn: 'root' })
export class RecurringService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/recurring`;

  list() {
    return this.http.get<RecurringTransaction[]>(this.baseUrl);
  }

  create(payload: RecurringRequest) {
    return this.http.post<RecurringTransaction>(this.baseUrl, payload);
  }

  toggle(id: number) {
    return this.http.put<RecurringTransaction>(`${this.baseUrl}/${id}/toggle`, {});
  }

  delete(id: number) {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}