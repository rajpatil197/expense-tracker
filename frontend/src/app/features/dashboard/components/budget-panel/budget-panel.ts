import { Component, input, output } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Budget, BudgetStatus } from '../../../../core/models/finance.models';
import { InrCurrencyPipe } from '../../../../shared/pipes/inr-currency-pipe';

@Component({
  selector: 'app-budget-panel',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatIconModule, InrCurrencyPipe],
  templateUrl: './budget-panel.html',
  styleUrl: './budget-panel.scss'
})
export class BudgetPanelComponent {
  budgets = input.required<Budget[]>();
  month = input.required<string>();

  addBudget = output<void>();
  editBudget = output<Budget>();
  deleteBudget = output<Budget>();

  statusLabel(status: BudgetStatus): string {
    switch (status) {
      case 'ON_TRACK': return 'On track';
      case 'WARNING':  return 'Near limit';
      case 'EXCEEDED': return 'Over budget';
    }
  }

  barWidth(pct: number): number {
    return Math.min(Math.max(pct, 0), 100);
  }
}