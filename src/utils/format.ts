import type { TravelerType } from '../types.ts';

const PKR_PER_USD = 278;

export function formatCurrency(amountPkr: number, travelerType: TravelerType): string {
  const rounded = Math.round(amountPkr);
  const pkr = `PKR ${rounded.toLocaleString('en-US')}`;
  if (travelerType === 'Foreign') {
    const usd = Math.round(rounded / PKR_PER_USD);
    return `${pkr} (≈ $${usd.toLocaleString('en-US')} USD)`;
  }
  return pkr;
}

export function formatCompactCurrency(amountPkr: number, travelerType: TravelerType): string {
  const rounded = Math.round(amountPkr);
  const pkr = `PKR ${rounded.toLocaleString('en-US')}`;
  if (travelerType === 'Foreign') {
    const usd = Math.round(rounded / PKR_PER_USD);
    return `${pkr} · ~$${usd}`;
  }
  return pkr;
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
