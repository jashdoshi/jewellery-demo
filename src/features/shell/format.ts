/** Presentation helpers: rupees with Indian grouping, whole rupees unless paise matter. */
export function rupees(paise: number, exact = false): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: exact ? 2 : 0,
    maximumFractionDigits: exact ? 2 : 0,
  }).format(paise / 100);
}
