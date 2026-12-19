import { Component, computed, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { MonthlyChartPoint } from '../../../../core/models/finance.models';

@Component({
  selector: 'app-expense-chart',
  standalone: true,
  imports: [MatCardModule, BaseChartDirective],
  templateUrl: './expense-chart.html',
  styleUrl: './expense-chart.scss'
})
export class ExpenseChart {
  points = input.required<MonthlyChartPoint[]>();

  private readonly inrFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  });

  private readonly axisFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
  });

  chartData = computed<ChartData<'bar'>>(() => {
    const pts = this.points();
    return {
      labels: pts.map((p) => p.label),
      datasets: [
        {
          label: 'Credited',
          data: pts.map((p) => p.credited),
          backgroundColor: '#16a34a',
          borderRadius: 6
        },
        {
          label: 'Debited',
          data: pts.map((p) => p.debited),
          backgroundColor: '#dc2626',
          borderRadius: 6
        }
      ]
    };
  });

  chartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${this.inrFormatter.format(Number(ctx.parsed.y ?? 0))}`
        }
      }
    },
    scales: {
     y: {
        beginAtZero: true,
        ticks: {
        precision: 0,
        callback: (value) => this.axisFormatter.format(Number(value))
               }
       }
    }
  };
}