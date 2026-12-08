import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'inr',
  standalone: true
})
export class InrCurrencyPipe implements PipeTransform {
  private readonly formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  transform(value: number | string | null | undefined): string {
    if (value === null || value === undefined || value === '') {
      return this.formatter.format(0);
    }
    const num = typeof value === 'string' ? Number(value) : value;
    return Number.isNaN(num) ? this.formatter.format(0) : this.formatter.format(num);
  }
}