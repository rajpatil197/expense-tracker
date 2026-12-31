import { Component, input, output } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RecurringTransaction } from '../../../../core/models/finance.models';
import { InrCurrencyPipe } from '../../../../shared/pipes/inr-currency-pipe';
import { FormatDatePipe } from '../../../../shared/pipes/format-date-pipe';

@Component({
  selector: 'app-recurring-panel',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatIconModule, MatTooltipModule, InrCurrencyPipe, FormatDatePipe],
  templateUrl: './recurring-panel.html',
  styleUrl: './recurring-panel.scss'
})
export class RecurringPanelComponent {
  rules = input.required<RecurringTransaction[]>();
  addRule = output<void>();
  toggleRule = output<RecurringTransaction>();
  deleteRule = output<RecurringTransaction>();
}
