import { Component, inject, input, output, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroupDirective,
  NgForm,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Category, CreateTransactionRequest, TransactionType } from '../../../../core/models/finance.models';
import { TransactionService } from '../../../../core/services/transaction';

class TouchedOrSubmittedMatcher implements ErrorStateMatcher {
  isErrorState(control: AbstractControl | null, form: FormGroupDirective | NgForm | null): boolean {
    return Boolean(control && control.invalid && (control.touched || form?.submitted));
  }
}

@Component({
  selector: 'app-transaction-forms',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './transaction-forms.html',
  styleUrl: './transaction-forms.scss'
})
export class TransactionFormsComponent {
  private fb = inject(FormBuilder);
  private txnService = inject(TransactionService);
  private snackBar = inject(MatSnackBar);

  accountId = input.required<number>();
  categories = input.required<Category[]>();
  transactionSaved = output<void>();

  savingCredit = signal(false);
  savingDebit = signal(false);

  readonly errorMatcher = new TouchedOrSubmittedMatcher();
  readonly today = this.formatDate(new Date());
  readonly maxDate = this.formatDate(new Date(new Date().setFullYear(new Date().getFullYear() + 1)));

  creditForm = this.fb.group({
    amount: [null as number | null, [Validators.required, Validators.min(0.01), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    note: ['', [Validators.maxLength(200)]],
    date: [this.today, [Validators.required]]
  });

  debitForm = this.fb.group({
    amount: [null as number | null, [Validators.required, Validators.min(0.01), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    categoryId: [null as number | null, [Validators.required]],
    note: ['', [Validators.maxLength(200)]],
    date: [this.today, [Validators.required]]
  });

  submitCredit(formDir: FormGroupDirective): void {
    if (this.creditForm.invalid) {
      this.creditForm.markAllAsTouched();
      return;
    }
    const val = this.creditForm.getRawValue();
    this.submit('CREDIT', {
      type: 'CREDIT',
      amount: Number(val.amount),
      note: val.note?.trim() || null,
      date: val.date || this.today
    }, formDir);
  }

  submitDebit(formDir: FormGroupDirective): void {
    if (this.debitForm.invalid) {
      this.debitForm.markAllAsTouched();
      return;
    }
    const val = this.debitForm.getRawValue();
    this.submit('DEBIT', {
      type: 'DEBIT',
      amount: Number(val.amount),
      categoryId: val.categoryId,
      note: val.note?.trim() || null,
      date: val.date || this.today
    }, formDir);
  }

  private submit(type: TransactionType, payload: CreateTransactionRequest, formDir: FormGroupDirective): void {
    const flag = type === 'CREDIT' ? this.savingCredit : this.savingDebit;
    flag.set(true);

    this.txnService.createTransaction(this.accountId(), payload).subscribe({
      next: () => {
        flag.set(false);
        if (type === 'CREDIT') {
          formDir.resetForm({ amount: null, note: '', date: this.today });
        } else {
          formDir.resetForm({ amount: null, categoryId: null, note: '', date: this.today });
        }
        this.snackBar.open(type === 'CREDIT' ? 'Money added!' : 'Expense saved!', 'OK', { duration: 2500 });
        this.transactionSaved.emit();
      },
      error: (err) => {
        flag.set(false);
        this.snackBar.open(err.error?.message || 'Failed to save transaction', 'Dismiss', { duration: 4000 });
      }
    });
  }

  private formatDate(d: Date): string {
    return d.toISOString().slice(0, 10);
  }
}
