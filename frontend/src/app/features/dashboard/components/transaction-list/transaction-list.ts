import { Component, DestroyRef, inject, input, output } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import {
  Category,
  PagedResponse,
  TotalsResponse,
  Transaction,
  TransactionFilterType
} from '../../../../core/models/finance.models';
import { InrCurrencyPipe } from '../../../../shared/pipes/inr-currency-pipe';
//import { Subject } from 'rxjs/internal/Subject';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-transaction-list',
  standalone: true,
  imports: [
    MatCardModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatIconModule,
    InrCurrencyPipe
  ],
  templateUrl: './transaction-list.html',
  styleUrl: './transaction-list.scss'
})
export class TransactionList {
  accountName = input.required<string>();
  selectedMonth = input.required<string>();
  showAllMonths = input.required<boolean>();
  filterType = input.required<TransactionFilterType>();
  pageData = input<PagedResponse<Transaction> | null>(null);
  totals = input<TotalsResponse | null>(null);
  categories = input.required<Category[]>();
  selectedCategoryId = input<number | null>(null);
  searchQuery = input<string>('');

  categoryFilterChange = output<number | null>();
  searchChange = output<string>();
  exportCsv = output<void>();
  monthChange = output<string>();
  showAllMonthsChange = output<boolean>();
  filterChange = output<TransactionFilterType>();
  pageChange = output<number>();
  editTransaction = output<Transaction>();
  deleteTransaction = output<Transaction>();
  printHistory = output<void>();

  private destroyRef = inject(DestroyRef);
  private searchInput$ = new Subject<string>();

constructor() {
  this.searchInput$
    .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
    .subscribe((term) => {
      if (term !== this.searchQuery()) {
        this.searchChange.emit(term);
      }
    });
}

onSearchInput(value: string): void {
  this.searchInput$.next(value);
}

clearSearch(inputEl: HTMLInputElement): void {
  inputEl.value = '';
  this.searchInput$.next('');
  this.searchChange.emit('');
}

  readonly todayStr = new Date().toLocaleDateString('en-IN');

 

  onMonthInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value) this.monthChange.emit(value);
  }
}