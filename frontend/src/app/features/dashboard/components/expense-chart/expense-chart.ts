import { Component, computed, inject, input } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { MonthlyChartPoint } from '../../../../core/models/finance.models';

@Component({
  selector: 'app-expense-chart',
  standalone: true,
  imports: [MatCardModule, MatIconModule, BaseChartDirective],
  templateUrl: './expense-chart.html',
  styleUrl: './expense-chart.scss'
})
export class ExpenseChart {
  private breakpointObserver = inject(BreakpointObserver);

  points = input.required<MonthlyChartPoint[]>();
  darkMode = input<boolean>(false);

  isPhone = toSignal(
    this.breakpointObserver.observe('(max-width: 599.98px)').pipe(map((r) => r.matches)),
    { initialValue: typeof window !== 'undefined' ? window.innerWidth < 600 : false }
  );

  private readonly inrFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  private readonly axisFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });

  hasData = computed(() => this.points().some((p) => p.credited > 0 || p.debited > 0));

  chartData = computed<ChartData<'bar'>>(() => {
    const pts = this.points();
    const dark = this.darkMode();
    const phone = this.isPhone();
    return {
      labels: pts.map((p) => (phone ? p.label.split(' ')[0] : p.label)),
      datasets: [
        {
          label: 'Credited',
          data: pts.map((p) => p.credited),
          backgroundColor: dark ? '#22c55e' : '#15803d',
          borderRadius: 6
        },
        {
          label: 'Debited',
          data: pts.map((p) => p.debited),
          backgroundColor: dark ? '#ef4444' : '#b91c1c',
          borderRadius: 6
        }
      ]
    };
  });

  chartOptions = computed<ChartConfiguration<'bar'>['options']>(() => {
    const dark = this.darkMode();
    const phone = this.isPhone();
    const tickColor = dark ? '#cbd5e1' : '#475569';
    const gridColor = dark ? 'rgba(241, 245, 249, 0.12)' : 'rgba(15, 23, 42, 0.08)';

    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: phone ? 'bottom' : 'top',
          labels: {
            color: tickColor,
            usePointStyle: true,
            pointStyle: 'rectRounded',
            padding: phone ? 12 : 16
          }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${this.inrFormatter.format(Number(ctx.parsed.y ?? 0))}`
          }
        }
      },
      scales: {
        x: {
          ticks: { color: tickColor },
          grid: { display: false }
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: tickColor,
            precision: 0,
            maxTicksLimit: phone ? 5 : 7,
            callback: (value) => this.axisFormatter.format(Math.round(Number(value)))
          },
          grid: { color: gridColor }
        }
      }
    };
  });
}
