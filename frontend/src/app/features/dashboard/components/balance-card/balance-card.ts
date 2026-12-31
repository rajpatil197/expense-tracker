import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { AccountSummary } from '../../../../core/models/finance.models';
import { InrCurrencyPipe } from '../../../../shared/pipes/inr-currency-pipe';
import { FormatMonthPipe } from '../../../../shared/pipes/format-date-pipe';

@Component({
  selector: 'app-balance-card',
  standalone: true,
  imports: [MatCardModule, MatIconModule, InrCurrencyPipe, FormatMonthPipe],
  templateUrl: './balance-card.html',
  styleUrl: './balance-card.scss'
})
export class BalanceCardComponent {
  summary = input<AccountSummary | null>(null);
}
