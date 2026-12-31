import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Category } from '../../../../core/models/finance.models';
import { TransactionService } from '../../../../core/services/transaction';

@Component({
  selector: 'app-category-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule
  ],
  templateUrl: './category-dialog.html',
  styleUrl: './category-dialog.scss'
})
export class CategoryDialogComponent {
  private fb = inject(FormBuilder);
  private txnService = inject(TransactionService);
  private snackBar = inject(MatSnackBar);
  private dialogRef = inject(MatDialogRef<CategoryDialogComponent>);
  private initialCategories = inject<Category[]>(MAT_DIALOG_DATA);

  categories = signal<Category[]>([...this.initialCategories]);
  saving = signal(false);
  changed = false;

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    description: ['', [Validators.maxLength(200)]]
  });

  addCategory(formDir: FormGroupDirective): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const { name, description } = this.form.getRawValue();

    this.txnService.createCategory(name.trim(), description.trim() || null).subscribe({
      next: (created) => {
        this.saving.set(false);
        this.changed = true;
        this.categories.update((list) => [...list, created]);
        formDir.resetForm({ name: '', description: '' });
        this.snackBar.open(`Added "${created.name}"`, 'OK', { duration: 2500 });
      },
      error: (err) => {
        this.saving.set(false);
        this.snackBar.open(err.error?.message || 'Could not add category', 'Dismiss', { duration: 4000 });
      }
    });
  }

  deleteCategory(cat: Category): void {
    this.txnService.deleteCategory(cat.id).subscribe({
      next: () => {
        this.changed = true;
        this.categories.update((list) => list.filter((c) => c.id !== cat.id));
        this.snackBar.open(`Deleted "${cat.name}"`, 'OK', { duration: 2500 });
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Could not delete category', 'Dismiss', { duration: 4000 });
      }
    });
  }

  close(): void {
    this.dialogRef.close(this.changed);
  }
}