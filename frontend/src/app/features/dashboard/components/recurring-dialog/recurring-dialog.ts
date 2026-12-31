import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { Account, Category, RecurrenceFrequency, TransactionType } from '../../../../core/models/finance.models';

export interface RecurringDialogData {
  accounts: Account[];
  categories: Category[];
  selectedAccountId: number;
}

@Component({
  selector: 'app-recurring-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule
  ],
  templateUrl: './recurring-dialog.html',
  styleUrl: './recurring-dialog.scss'
})
export class RecurringDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<RecurringDialogComponent>);
  data = inject<RecurringDialogData>(MAT_DIALOG_DATA);

  readonly today = new Date().toISOString().slice(0, 10);
  readonly frequencies: RecurrenceFrequency[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'];

  form = this.fb.group({
    accountId: [this.data.selectedAccountId, [Validators.required]],
    type: ['DEBIT' as TransactionType, [Validators.required]],
    categoryId: [null as number | null, [Validators.required]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    frequency: ['MONTHLY' as RecurrenceFrequency, [Validators.required]],
    nextRunDate: [this.today, [Validators.required]],
    endDate: [''],
    note: ['', [Validators.maxLength(200)]]
  });

  onTypeChange(type: TransactionType): void {
    const catCtrl = this.form.controls.categoryId;
    if (type === 'DEBIT') {
      catCtrl.setValidators([Validators.required]);
    } else {
      catCtrl.clearValidators();
      catCtrl.setValue(null);
    }
    catCtrl.updateValueAndValidity();
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.dialogRef.close({
      accountId: v.accountId!,
      type: v.type!,
      amount: Number(v.amount),
      categoryId: v.type === 'DEBIT' ? v.categoryId : null,
      frequency: v.frequency!,
      nextRunDate: v.nextRunDate || this.today,
      endDate: v.endDate || null,
      note: v.note?.trim() || null
    });
  }
}