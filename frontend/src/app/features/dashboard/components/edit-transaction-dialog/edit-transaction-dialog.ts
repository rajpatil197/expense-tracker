import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { Category, Transaction } from '../../../../core/models/finance.models';

export interface EditTransactionDialogData {
  transaction: Transaction;
  categories: Category[];
}

@Component({
  selector: 'app-edit-transaction-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule
  ],
  templateUrl: './edit-transaction-dialog.html',
  styleUrl: './edit-transaction-dialog.scss'
})
export class EditTransactionDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<EditTransactionDialogComponent>);
  data = inject<EditTransactionDialogData>(MAT_DIALOG_DATA);

  readonly isDebit = this.data.transaction.type === 'DEBIT';
  readonly maxDate = new Date(new Date().setFullYear(new Date().getFullYear() + 1))
    .toISOString()
    .slice(0, 10);

  form = this.fb.group({
    amount: [
      this.data.transaction.amount,
      [Validators.required, Validators.min(0.01), Validators.pattern(/^\d+(\.\d{1,2})?$/)]
    ],
    categoryId: [
      this.data.transaction.categoryId,
      this.isDebit ? [Validators.required] : []
    ],
    date: [this.data.transaction.date, [Validators.required]],
    note: [this.data.transaction.note ?? '', [Validators.maxLength(200)]]
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.dialogRef.close({
      amount: Number(v.amount),
      categoryId: this.isDebit ? v.categoryId : null,
      date: v.date,
      note: v.note?.trim() || null
    });
  }
}