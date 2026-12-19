import { Component, computed, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { CategoryChartResponse } from '../../../../core/models/finance.models';
import { InrCurrencyPipe } from '../../../../shared/pipes/inr-currency-pipe';

@Component({
  selector: 'app-category-donut',
  standalone: true,
  imports: [MatCardModule, BaseChartDirective, InrCurrencyPipe],
  templateUrl: './category-donut.html',
  styleUrl: './category-donut.scss'
})
export class CategoryDonutComponent {
  data = input<CategoryChartResponse | null>(null);

  private readonly palette = [
    '#2563eb', '#16a34a', '#ea580c', '#9333ea',
    '#dc2626', '#0891b2', '#ca8a04', '#db2777'
  ];

  private readonly inrFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  });

  chartData = computed<ChartData<'doughnut'>>(() => {
    const slices = this.data()?.categories ?? [];
    return {
      labels: slices.map((s) => s.categoryName),
      datasets: [
        {
          data: slices.map((s) => s.amount),
          backgroundColor: slices.map((_, i) => this.palette[i % this.palette.length]),
          borderWidth: 2
        }
      ]
    };
  });

  chartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    plugins: {
      legend: { position: 'bottom' },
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