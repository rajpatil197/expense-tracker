import { Pipe, PipeTransform } from '@angular/core';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatIsoDate(value: string | Date | null | undefined): string {
  if (!value) return '—';

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '—';
    const day = String(value.getDate()).padStart(2, '0');
    const month = MONTHS_SHORT[value.getMonth()];
    const year = value.getFullYear();
    return `${day} ${month} ${year}`;
  }

  const trimmed = value.trim();
  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const monthIdx = Number(ymdMatch[2]) - 1;
    const day = Number(ymdMatch[3]);
    if (monthIdx >= 0 && monthIdx < 12 && day >= 1 && day <= 31) {
      return `${String(day).padStart(2, '0')} ${MONTHS_SHORT[monthIdx]} ${year}`;
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  return `${String(parsed.getDate()).padStart(2, '0')} ${MONTHS_SHORT[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

export function formatYearMonth(value: string | null | undefined): string {
  if (!value) return '';
  const match = /^(\d{4})-(\d{2})$/.exec(value.trim());
  if (!match) return value;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return value;
  return `${MONTHS_SHORT[monthIdx]} ${year}`;
}

@Pipe({
  name: 'formatDate',
  standalone: true
})
export class FormatDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined): string {
    return formatIsoDate(value);
  }
}

@Pipe({
  name: 'formatMonth',
  standalone: true
})
export class FormatMonthPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return formatYearMonth(value);
  }
}
