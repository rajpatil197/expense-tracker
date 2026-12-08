import { Component, OnInit, inject, signal } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/services/auth';
import { AccountService } from '../../../core/services/account';
import { TransactionService } from '../../../core/services/transaction';
import { Account, AccountSummary, Category } from '../../../core/models/finance.models';
import { AccountTabsComponent } from '../components/account-tabs/account-tabs';
import { BalanceCardComponent } from '../components/balance-card/balance-card';
import { TransactionFormsComponent } from '../components/transaction-forms/transaction-forms';
import { AccountDialogComponent } from '../components/account-dialog/account-dialog';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    MatToolbarModule,
    MatButtonModule,
    AccountTabsComponent,
    BalanceCardComponent,
    TransactionFormsComponent
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class DashboardComponent implements OnInit {
  auth = inject(AuthService);
  private accountService = inject(AccountService);
  private txnService = inject(TransactionService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  accounts = signal<Account[]>([]);
  categories = signal<Category[]>([]);
  selectedAccountId = signal<number | null>(null);
  selectedMonth = signal<string>(new Date().toISOString().slice(0, 7)); // e.g. "2026-12"
  summary = signal<AccountSummary | null>(null);

  ngOnInit(): void {
    this.txnService.listCategories().subscribe((cats) => this.categories.set(cats));
    this.loadAccounts();
  }

  loadAccounts(preferAccountId?: number): void {
    this.accountService.listAccounts().subscribe((list) => {
      this.accounts.set(list);
      const targetId = preferAccountId ?? this.selectedAccountId();
      const exists = list.some((a) => a.id === targetId);
      const nextId = exists ? targetId! : (list[0]?.id ?? null);

      this.selectedAccountId.set(nextId);
      if (nextId) this.loadAccountData(nextId);
      else this.summary.set(null);
    });
  }

  onSelectAccount(id: number): void {
    this.selectedAccountId.set(id);
    this.loadAccountData(id);
  }

  loadAccountData(accountId: number): void {
    this.accountService.getSummary(accountId, this.selectedMonth()).subscribe((s) => this.summary.set(s));
  }

  onTransactionSaved(): void {
    const id = this.selectedAccountId();
    if (id) {
      this.loadAccountData(id);
      this.accountService.listAccounts().subscribe((list) => this.accounts.set(list));
    }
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
}