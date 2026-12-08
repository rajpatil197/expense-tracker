import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';

export interface AccountDialogData {
  mode: 'create' | 'rename';
  initialName?: string;
}

@Component({
  selector: 'app-account-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  templateUrl: './account-dialog.html',
  styleUrl: './account-dialog.scss'
})
export class AccountDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<AccountDialogComponent>);
  data = inject<AccountDialogData>(MAT_DIALOG_DATA);

  form = this.fb.nonNullable.group({
    name: [this.data.initialName ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(40)]],
    openingBalance: [null as number | null, [Validators.min(0), Validators.pattern(/^\d+(\.\d{1,2})?$/)]]
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, openingBalance } = this.form.getRawValue();
    this.dialogRef.close({
      name: name.trim(),
      openingBalance: this.data.mode === 'create' && openingBalance !== null ? Number(openingBalance) : undefined
    });
  }
}