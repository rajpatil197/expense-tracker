import { Component, DestroyRef, inject, input, output } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged, map } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  Category,
  PagedResponse,
  TotalsResponse,
  Transaction,
  TransactionFilterType
} from '../../../../core/models/finance.models';
import { InrCurrencyPipe } from '../../../../shared/pipes/inr-currency-pipe';
import { FormatDatePipe, FormatMonthPipe, formatIsoDate } from '../../../../shared/pipes/format-date-pipe';

@Component({
  selector: 'app-transaction-list',
  standalone: true,
  imports: [
    MatCardModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    InrCurrencyPipe,
    FormatDatePipe,
    FormatMonthPipe
  ],
  templateUrl: './transaction-list.html',
  styleUrl: './transaction-list.scss'
})
export class TransactionList {
  private breakpointObserver = inject(BreakpointObserver);
  private destroyRef = inject(DestroyRef);
  private searchInput$ = new Subject<string>();

  isPhone = toSignal(
    this.breakpointObserver.observe('(max-width: 599.98px)').pipe(map((r) => r.matches)),
    { initialValue: typeof window !== 'undefined' ? window.innerWidth < 600 : false }
  );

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

  readonly todayStr = formatIsoDate(new Date());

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

  onMonthInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value) {
      if (this.showAllMonths()) {
        this.showAllMonthsChange.emit(false);
      }
      this.monthChange.emit(value);
    }
  }

  toggleAllMonths(): void {
    this.showAllMonthsChange.emit(!this.showAllMonths());
  }

  absValue(val: number): number {
    return Math.abs(val);
  }
}
