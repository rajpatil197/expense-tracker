import { Component, computed, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { CategoryChartResponse } from '../../../../core/models/finance.models';
import { InrCurrencyPipe } from '../../../../shared/pipes/inr-currency-pipe';
import { FormatMonthPipe } from '../../../../shared/pipes/format-date-pipe';

@Component({
  selector: 'app-category-donut',
  standalone: true,
  imports: [MatCardModule, MatIconModule, BaseChartDirective, InrCurrencyPipe, FormatMonthPipe],
  templateUrl: './category-donut.html',
  styleUrl: './category-donut.scss'
})
export class CategoryDonutComponent {
  data = input<CategoryChartResponse | null>(null);
  darkMode = input<boolean>(false);

  // Distinct categorical palette — deliberately excludes semantic credit-green, debit-red, and primary-blue
  private readonly palette = [
    '#7c3aed',
    '#0891b2',
    '#d97706',
    '#db2777',
    '#4f46e5',
    '#0d9488',
    '#a21caf',
    '#64748b'
  ];

  private readonly inrFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  colorForIndex(index: number): string {
    return this.palette[index % this.palette.length];
  }

  chartData = computed<ChartData<'doughnut'>>(() => {
    const slices = this.data()?.categories ?? [];
    const borderColor = this.darkMode() ? '#111827' : '#ffffff';
    return {
      labels: slices.map((s) => s.categoryName),
      datasets: [
        {
          data: slices.map((s) => s.amount),
          backgroundColor: slices.map((_, i) => this.colorForIndex(i)),
          borderColor,
          borderWidth: 2,
          hoverOffset: 4
        }
      ]
    };
  });

  chartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const slice = this.data()?.categories[ctx.dataIndex];
            const amt = this.inrFormatter.format(Number(ctx.parsed ?? 0));
            return slice ? `${slice.categoryName}: ${amt} (${slice.percentage}%)` : amt;
          }
        }
      }
    }
  };
}
