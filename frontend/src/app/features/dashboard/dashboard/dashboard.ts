import { Component, OnInit, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AuthService } from '../../../core/services/auth';
import { AccountService } from '../../../core/services/account';
import { TransactionService } from '../../../core/services/transaction';
import { BudgetService } from '../../../core/services/budget';
import {
  Account,
  AccountSummary,
  Budget,
  Category,
  CategoryChartResponse,
  MonthlyChartPoint,
  PagedResponse,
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

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    AccountTabsComponent,
    BalanceCardComponent,
    TransactionFormsComponent,
    ExpenseChart,
    CategoryDonutComponent,
    BudgetPanelComponent,
    TransactionList
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class DashboardComponent implements OnInit {
  auth = inject(AuthService);
  private accountService = inject(AccountService);
  private txnService = inject(TransactionService);
  private budgetService = inject(BudgetService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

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

  darkMode = signal(localStorage.getItem('theme') === 'dark');

  ngOnInit(): void {
    this.applyTheme();
    this.txnService.listCategories().subscribe((cats) => this.categories.set(cats));
    this.loadAccounts();
  }

  toggleDarkMode(): void {
    this.darkMode.update((v) => !v);
    localStorage.setItem('theme', this.darkMode() ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme(): void {
    document.documentElement.setAttribute('data-theme', this.darkMode() ? 'dark' : 'light');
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
    const ref = this.dialog.open(EditTransactionDialogComponent, {
      width: '420px',
      data: { transaction: txn, categories: this.categories() }
    });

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
      width: '360px',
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
    const ref = this.dialog.open(AccountDialogComponent, { width: '400px', data: { mode: 'create' } });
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
    const ref = this.dialog.open(AccountDialogComponent, {
      width: '400px',
      data: { mode: 'rename', initialName: acc.name }
    });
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
      width: '380px',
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

    const ref = this.dialog.open(BudgetDialogComponent, {
      width: '400px',
      data: { month: this.selectedMonth(), categories: this.categories(), existing }
    });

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
      width: '360px',
      data: {
        title: 'Delete Budget',
        message: `Remove ${budget.categoryName} budget for ${budget.month}?`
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
    const ref = this.dialog.open(CategoryDialogComponent, {
      width: '420px',
      data: this.categories()
    });
    ref.afterClosed().subscribe((changed) => {
      if (!changed) return;
      this.txnService.listCategories().subscribe((cats) => this.categories.set(cats));
      const id = this.selectedAccountId();
      if (id) this.loadAccountData(id);
    });
  }
}