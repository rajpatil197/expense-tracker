import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { Account } from '../../../../core/models/finance.models';

export interface TransferDialogData {
  accounts: Account[];
  selectedAccountId: number;
}

@Component({
  selector: 'app-transfer-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule
  ],
  templateUrl: './transfer-dialog.html',
  styleUrl: './transfer-dialog.scss'
})
export class TransferDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<TransferDialogComponent>);
  data = inject<TransferDialogData>(MAT_DIALOG_DATA);

  readonly today = new Date().toISOString().slice(0, 10);
  readonly maxDate = new Date(new Date().setFullYear(new Date().getFullYear() + 1))
    .toISOString()
    .slice(0, 10);

  private defaultDestId =
    this.data.accounts.find((a) => a.id !== this.data.selectedAccountId)?.id ?? null;

  form = this.fb.group({
    fromAccountId: [this.data.selectedAccountId, [Validators.required]],
    toAccountId: [this.defaultDestId, [Validators.required]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    date: [this.today, [Validators.required]],
    note: ['', [Validators.maxLength(200)]]
  });

  get sameAccountSelected(): boolean {
    const { fromAccountId, toAccountId } = this.form.getRawValue();
    return fromAccountId !== null && fromAccountId === toAccountId;
  }

  save(): void {
    if (this.form.invalid || this.sameAccountSelected) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.dialogRef.close({
      fromAccountId: v.fromAccountId!,
      toAccountId: v.toAccountId!,
      amount: Number(v.amount),
      date: v.date || this.today,
      note: v.note?.trim() || null
    });
  }
}