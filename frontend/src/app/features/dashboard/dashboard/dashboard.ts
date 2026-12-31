import { Component, OnInit, inject, signal } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { forkJoin, map } from 'rxjs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AuthService } from '../../../core/services/auth';
import { AccountService } from '../../../core/services/account';
import { TransactionService } from '../../../core/services/transaction';
import { BudgetService } from '../../../core/services/budget';
import { RecurringService } from '../../../core/services/recurring';
import {
  Account,
  AccountSummary,
  Budget,
  Category,
  CategoryChartResponse,
  MonthlyChartPoint,
  PagedResponse,
  RecurringTransaction,
  TotalsResponse,
  Transaction,
  TransactionFilterType
} from '../../../core/models/finance.models';

import { AccountTabsComponent } from '../components/account-tabs/account-tabs';
import { BalanceCardComponent } from '../components/balance-card/balance-card';
import { TransactionFormsComponent } from '../components/transaction-forms/transaction-forms';
import { ExpenseChart } from '../components/expense-chart/expense-chart';
import { CategoryDonutComponent } from '../components/category-donut/category-donut';
import { BudgetPanelComponent } from '../components/budget-panel/budget-panel';
import { TransactionList } from '../components/transaction-list/transaction-list';
import { AccountDialogComponent } from '../components/account-dialog/account-dialog';
import { EditTransactionDialogComponent } from '../components/edit-transaction-dialog/edit-transaction-dialog';
import { BudgetDialogComponent } from '../components/budget-dialog/budget-dialog';
import { CategoryDialogComponent } from '../components/category-dialog/category-dialog';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { RecurringPanelComponent } from '../components/recurring-panel/recurring-panel';
import { TransferDialogComponent } from '../components/transfer-dialog/transfer-dialog';
import { RecurringDialogComponent } from '../components/recurring-dialog/recurring-dialog';
import { formatYearMonth } from '../../../shared/pipes/format-date-pipe';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    AccountTabsComponent,
    BalanceCardComponent,
    TransactionFormsComponent,
    ExpenseChart,
    CategoryDonutComponent,
    BudgetPanelComponent,
    RecurringPanelComponent,
    TransactionList
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class DashboardComponent implements OnInit {
  auth = inject(AuthService);
  private breakpointObserver = inject(BreakpointObserver);
  private accountService = inject(AccountService);
  private txnService = inject(TransactionService);
  private budgetService = inject(BudgetService);
  private recurringService = inject(RecurringService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  isPhone = toSignal(
    this.breakpointObserver.observe('(max-width: 599.98px)').pipe(map((r) => r.matches)),
    { initialValue: typeof window !== 'undefined' ? window.innerWidth < 600 : false }
  );

  accounts = signal<Account[]>([]);
  categories = signal<Category[]>([]);
  selectedAccountId = signal<number | null>(null);
  selectedMonth = signal<string>(new Date().toISOString().slice(0, 7));

  showAllMonths = signal(false);
  filterType = signal<TransactionFilterType>('ALL');
  selectedCategoryId = signal<number | null>(null);
  searchQuery = signal<string>('');
  currentPage = signal(0);

  summary = signal<AccountSummary | null>(null);
  chartPoints = signal<MonthlyChartPoint[]>([]);
  categoryChart = signal<CategoryChartResponse | null>(null);
  budgets = signal<Budget[]>([]);
  pageData = signal<PagedResponse<Transaction> | null>(null);
  totals = signal<TotalsResponse | null>(null);
  recurringRules = signal<RecurringTransaction[]>([]);

  activeTab = signal<'overview' | 'transactions' | 'budgets' | 'recurring'>('overview');
  readonly dashboardTabs: ReadonlyArray<{
    id: 'overview' | 'transactions' | 'budgets' | 'recurring';
    label: string;
    mobileLabel: string;
    icon: string;
  }> = [
    { id: 'overview', label: 'Overview', mobileLabel: 'Overview', icon: 'dashboard' },
    { id: 'transactions', label: 'Transactions', mobileLabel: 'History', icon: 'receipt_long' },
    { id: 'budgets', label: 'Budgets', mobileLabel: 'Budgets', icon: 'savings' },
    { id: 'recurring', label: 'Recurring', mobileLabel: 'Recurring', icon: 'repeat' }
  ];

  darkMode = signal(localStorage.getItem('theme') === 'dark');

  setActiveTab(tab: 'overview' | 'transactions' | 'budgets' | 'recurring'): void {
    this.activeTab.set(tab);
  }

  onTabKeydown(event: KeyboardEvent, index: number): void {
    const count = this.dashboardTabs.length;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % count;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + count) % count;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = count - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      this.activeTab.set(this.dashboardTabs[nextIndex].id);
      const tabButtons = (event.currentTarget as HTMLElement)?.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      tabButtons?.[nextIndex]?.focus();
    }
  }

  ngOnInit(): void {
    this.applyTheme();
    this.txnService.listCategories().subscribe((cats) => this.categories.set(cats));
    this.recurringService.list().subscribe({
      next: (rules) => {
        this.recurringRules.set(rules);
        this.loadAccounts();
      },
      error: () => this.loadAccounts()
    });
  }

  toggleDarkMode(): void {
    this.darkMode.update((v) => !v);
    localStorage.setItem('theme', this.darkMode() ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme(): void {
    document.documentElement.setAttribute('data-theme', this.darkMode() ? 'dark' : 'light');
  }

  private responsiveDialogConfig<D>(data: D): MatDialogConfig<D> {
    if (this.isPhone()) {
      return {
        width: '100vw',
        maxWidth: '100vw',
        height: '100dvh',
        maxHeight: '100dvh',
        panelClass: 'responsive-dialog-panel',
        data
      };
    }
    return {
      width: '92vw',
      maxWidth: '480px',
      panelClass: 'responsive-dialog-panel',
      data
    };
  }

  loadAccounts(preferAccountId?: number): void {
    this.accountService.listAccounts().subscribe((list) => {
      this.accounts.set(list);
      const targetId = preferAccountId ?? this.selectedAccountId();
      const exists = list.some((a) => a.id === targetId);
      const nextId = exists ? targetId! : (list[0]?.id ?? null);

      this.selectedAccountId.set(nextId);
      if (nextId) {
        this.loadAccountData(nextId);
      } else {
        this.summary.set(null);
        this.chartPoints.set([]);
        this.categoryChart.set(null);
        this.budgets.set([]);
        this.pageData.set(null);
        this.totals.set(null);
      }
    });
  }

  onSelectAccount(id: number): void {
    this.selectedAccountId.set(id);
    this.currentPage.set(0);
    this.loadAccountData(id);
  }

  loadAccountData(accountId: number): void {
    const monthForSummary = this.selectedMonth();
    const monthForHistory = this.showAllMonths() ? null : monthForSummary;
    const categoryId = this.selectedCategoryId();
    const q = this.searchQuery();

    forkJoin({
      summary: this.accountService.getSummary(accountId, monthForSummary),
      chart: this.txnService.getChart(accountId, monthForSummary, 6),
      categoryChart: this.txnService.getCategoryChart(accountId, monthForSummary),
      budgets: this.budgetService.listBudgets(accountId, monthForSummary),
      txns: this.txnService.listTransactions(accountId, monthForHistory, this.filterType(), categoryId, q, this.currentPage(), 20),
      totals: this.txnService.getTotals(accountId, monthForHistory, this.filterType(), categoryId, q)
    }).subscribe(({ summary, chart, categoryChart, budgets, txns, totals }) => {
      this.summary.set(summary);
      this.chartPoints.set(chart);
      this.categoryChart.set(categoryChart);
      this.budgets.set(budgets);
      this.pageData.set(txns);
      this.totals.set(totals);
    });
  }

  onTransactionSaved(): void {
    const id = this.selectedAccountId();
    if (id) {
      this.loadAccountData(id);
      this.accountService.listAccounts().subscribe((list) => this.accounts.set(list));
    }
  }

  onMonthChange(month: string): void {
    this.selectedMonth.set(month);
    this.currentPage.set(0);
    const id = this.selectedAccountId();
    if (id) this.loadAccountData(id);
  }

  onShowAllMonthsChange(all: boolean): void {
    this.showAllMonths.set(all);
    this.currentPage.set(0);
    const id = this.selectedAccountId();
    if (id) this.loadAccountData(id);
  }

  onFilterChange(filter: TransactionFilterType): void {
    this.filterType.set(filter);
    this.currentPage.set(0);
    const id = this.selectedAccountId();
    if (id) this.loadAccountData(id);
  }

  onCategoryFilterChange(catId: number | null): void {
    this.selectedCategoryId.set(catId);
    this.currentPage.set(0);
    const id = this.selectedAccountId();
    if (id) this.loadAccountData(id);
  }

  onSearchChange(q: string): void {
    this.searchQuery.set(q);
    this.currentPage.set(0);
    const id = this.selectedAccountId();
    if (id) this.loadAccountData(id);
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
    const id = this.selectedAccountId();
    if (id) this.loadAccountData(id);
  }

  onExportCsv(): void {
    const id = this.selectedAccountId();
    if (!id) return;
    const month = this.showAllMonths() ? null : this.selectedMonth();

    this.txnService
      .exportCsv(id, month, this.filterType(), this.selectedCategoryId(), this.searchQuery())
      .subscribe((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transactions-${this.summary()?.accountName || id}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      });
  }

  onEditTransaction(txn: Transaction): void {
    const ref = this.dialog.open(
      EditTransactionDialogComponent,
      this.responsiveDialogConfig({ transaction: txn, categories: this.categories() })
    );

    ref.afterClosed().subscribe((result) => {
      if (!result) return;
      this.txnService.updateTransaction(txn.id, result).subscribe({
        next: () => {
          this.snackBar.open('Transaction updated', 'OK', { duration: 2500 });
          this.onTransactionSaved();
        },
        error: (err) => {
          this.snackBar.open(err.error?.message || 'Update failed', 'Dismiss', { duration: 4000 });
        }
      });
    });
  }

  onDeleteTransaction(txn: Transaction): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: 'min(92vw, 380px)',
      maxWidth: '380px',
      data: {
        title: 'Delete Transaction',
        message: `Delete this ${txn.type.toLowerCase()} of ₹${txn.amount}?`
      }
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.txnService.deleteTransaction(txn.id).subscribe(() => {
        this.onTransactionSaved();

        const snackRef = this.snackBar.open('Transaction deleted', 'UNDO', { duration: 10000 });
        snackRef.onAction().subscribe(() => {
          this.txnService.restoreTransaction(txn.id).subscribe({
            next: () => {
              this.snackBar.open('Transaction restored', 'OK', { duration: 2500 });
              this.onTransactionSaved();
            },
            error: (err) => {
              this.snackBar.open(err.error?.message || 'Undo window expired', 'Dismiss', { duration: 3000 });
            }
          });
        });
      });
    });
  }

  onPrintHistory(): void {
    window.print();
  }

  openAddAccount(): void {
    const ref = this.dialog.open(AccountDialogComponent, this.responsiveDialogConfig({ mode: 'create' as const }));
    ref.afterClosed().subscribe((result) => {
      if (!result) return;
      this.accountService.createAccount(result).subscribe({
        next: (created) => {
          this.snackBar.open(`Account "${created.name}" created`, 'OK', { duration: 2500 });
          this.loadAccounts(created.id);
        },
        error: (err) => this.snackBar.open(err.error?.message || 'Could not create account', 'Dismiss', { duration: 4000 })
      });
    });
  }

  openRenameAccount(acc: Account): void {
    const ref = this.dialog.open(
      AccountDialogComponent,
      this.responsiveDialogConfig({ mode: 'rename' as const, initialName: acc.name })
    );
    ref.afterClosed().subscribe((result) => {
      if (!result) return;
      this.accountService.renameAccount(acc.id, result.name).subscribe({
        next: () => {
          this.snackBar.open('Account renamed', 'OK', { duration: 2500 });
          this.loadAccounts(acc.id);
        },
        error: (err) => this.snackBar.open(err.error?.message || 'Rename failed', 'Dismiss', { duration: 4000 })
      });
    });
  }

  confirmDeleteAccount(acc: Account): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: 'min(92vw, 380px)',
      maxWidth: '380px',
      data: {
        title: 'Delete Account',
        message: `Delete "${acc.name}" and ALL of its transactions? This cannot be undone.`
      }
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.accountService.deleteAccount(acc.id).subscribe(() => {
        this.snackBar.open(`Deleted "${acc.name}"`, 'OK', { duration: 2500 });
        this.loadAccounts();
      });
    });
  }

  openBudgetDialog(existing?: Budget): void {
    const accountId = this.selectedAccountId();
    if (!accountId) return;

    const ref = this.dialog.open(
      BudgetDialogComponent,
      this.responsiveDialogConfig({ month: this.selectedMonth(), categories: this.categories(), existing })
    );

    ref.afterClosed().subscribe((result) => {
      if (!result) return;
      this.budgetService.saveBudget(accountId, result).subscribe({
        next: () => {
          this.snackBar.open('Budget saved', 'OK', { duration: 2500 });
          this.loadAccountData(accountId);
        },
        error: (err) => this.snackBar.open(err.error?.message || 'Could not save budget', 'Dismiss', { duration: 4000 })
      });
    });
  }

  onDeleteBudget(budget: Budget): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: 'min(92vw, 380px)',
      maxWidth: '380px',
      data: {
        title: 'Delete Budget',
        message: `Remove ${budget.categoryName} budget for ${formatYearMonth(budget.month)}?`
      }
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.budgetService.deleteBudget(budget.id).subscribe(() => {
        this.snackBar.open('Budget deleted', 'OK', { duration: 2500 });
        const id = this.selectedAccountId();
        if (id) this.loadAccountData(id);
      });
    });
  }

  openCategoryDialog(): void {
    const ref = this.dialog.open(CategoryDialogComponent, this.responsiveDialogConfig(this.categories()));
    ref.afterClosed().subscribe((changed) => {
      if (!changed) return;
      this.txnService.listCategories().subscribe((cats) => this.categories.set(cats));
      const id = this.selectedAccountId();
      if (id) this.loadAccountData(id);
    });
  }

  openTransferDialog(): void {
    const id = this.selectedAccountId();
    if (!id || this.accounts().length < 2) return;

    const ref = this.dialog.open(
      TransferDialogComponent,
      this.responsiveDialogConfig({ accounts: this.accounts(), selectedAccountId: id })
    );
    ref.afterClosed().subscribe((result) => {
      if (!result) return;
      this.txnService.createTransfer(result).subscribe({
        next: () => {
          this.snackBar.open('Transfer completed', 'OK', { duration: 2500 });
          this.onTransactionSaved();
        },
        error: (err) => this.snackBar.open(err.error?.message || 'Transfer failed', 'Dismiss', { duration: 4000 })
      });
    });
  }

  openRecurringDialog(): void {
    const id = this.selectedAccountId();
    if (!id) return;

    const ref = this.dialog.open(
      RecurringDialogComponent,
      this.responsiveDialogConfig({ accounts: this.accounts(), categories: this.categories(), selectedAccountId: id })
    );
    ref.afterClosed().subscribe((result) => {
      if (!result) return;
      this.recurringService.create(result).subscribe({
        next: () => {
          this.snackBar.open('Recurring rule added', 'OK', { duration: 2500 });
          this.recurringService.list().subscribe((rules) => this.recurringRules.set(rules));
          this.onTransactionSaved();
        },
        error: (err) => this.snackBar.open(err.error?.message || 'Failed to add rule', 'Dismiss', { duration: 4000 })
      });
    });
  }

  onToggleRecurring(rule: RecurringTransaction): void {
    this.recurringService.toggle(rule.id).subscribe(() => {
      this.recurringService.list().subscribe((rules) => this.recurringRules.set(rules));
    });
  }

  onDeleteRecurring(rule: RecurringTransaction): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: 'min(92vw, 380px)',
      maxWidth: '380px',
      data: { title: 'Delete Recurring Rule', message: `Stop and delete "${rule.note || rule.categoryName || 'this rule'}"?` }
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.recurringService.delete(rule.id).subscribe(() => {
        this.snackBar.open('Recurring rule deleted', 'OK', { duration: 2500 });
        this.recurringService.list().subscribe((rules) => this.recurringRules.set(rules));
      });
    });
  }
}
