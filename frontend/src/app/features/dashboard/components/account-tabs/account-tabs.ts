import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Account } from '../../../../core/models/finance.models';

@Component({
  selector: 'app-account-tabs',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule],
  templateUrl: './account-tabs.html',
  styleUrl: './account-tabs.scss'
})
export class AccountTabsComponent {
  accounts = input.required<Account[]>();
  selectedId = input<number | null>(null);

  selectedAccount = computed(() => {
    const id = this.selectedId();
    return id ? (this.accounts().find((a) => a.id === id) ?? null) : null;
  });

  selectAccount = output<number>();
  addAccount = output<void>();
  renameAccount = output<Account>();
  deleteAccount = output<Account>();
  transfer = output<void>();
}
