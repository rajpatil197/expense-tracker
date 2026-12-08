import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Account } from '../../../../core/models/finance.models';

@Component({
  selector: 'app-account-tabs',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './account-tabs.html',
  styleUrl: './account-tabs.scss'
})
export class AccountTabsComponent {
  accounts = input.required<Account[]>();
  selectedId = input<number | null>(null);

  selectAccount = output<number>();
  addAccount = output<void>();
  renameAccount = output<Account>();
  deleteAccount = output<Account>();
}