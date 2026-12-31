import { Component, input, output } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Budget } from '../../../../core/models/finance.models';
import { InrCurrencyPipe } from '../../../../shared/pipes/inr-currency-pipe';
import { FormatMonthPipe } from '../../../../shared/pipes/format-date-pipe';

@Component({
  selector: 'app-budget-panel',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatIconModule, MatTooltipModule, InrCurrencyPipe, FormatMonthPipe],
  templateUrl: './budget-panel.html',
  styleUrl: './budget-panel.scss'
})
export class BudgetPanelComponent {
  budgets = input.required<Budget[]>();
  month = input.required<string>();

  addBudget = output<void>();
  editBudget = output<Budget>();
  deleteBudget = output<Budget>();

  tierClass(pct: number): 'green' | 'orange' | 'red' {
    if (pct >= 100) return 'red';
    if (pct >= 80) return 'orange';
    return 'green';
  }

  statusLabel(pct: number): string {
    if (pct >= 100) return 'Over budget';
    if (pct >= 80) return 'Near limit';
    return 'On track';
  }

  statusIcon(pct: number): string {
    if (pct >= 100) return 'error_outline';
    if (pct >= 80) return 'warning_amber';
    return 'check_circle_outline';
  }

  barWidth(pct: number): number {
    return Math.min(Math.max(pct, 0), 100);
  }

  absAmount(val: number): number {
    return Math.abs(val);
  }
}
