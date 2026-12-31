import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { Budget, Category } from '../../../../core/models/finance.models';
import { FormatMonthPipe } from '../../../../shared/pipes/format-date-pipe';

export interface BudgetDialogData {
  month: string;
  categories: Category[];
  existing?: Budget;
}

@Component({
  selector: 'app-budget-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    FormatMonthPipe
  ],
  templateUrl: './budget-dialog.html',
  styleUrl: './budget-dialog.scss'
})
export class BudgetDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<BudgetDialogComponent>);
  data = inject<BudgetDialogData>(MAT_DIALOG_DATA);

  form = this.fb.group({
    categoryId: [
      this.data.existing?.categoryId ?? (null as number | null),
      [Validators.required]
    ],
    amount: [
      this.data.existing?.budgetAmount ?? (null as number | null),
      [Validators.required, Validators.min(0.01), Validators.pattern(/^\d+(\.\d{1,2})?$/)]
    ]
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.dialogRef.close({
      categoryId: v.categoryId!,
      month: this.data.month,
      amount: Number(v.amount)
    });
  }
}