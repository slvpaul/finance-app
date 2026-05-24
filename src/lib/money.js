export function dollarsToCents(value) {
  return Math.round(Number(value || 0) * 100);
}

export function centsToDollars(cents) {
  return (Number(cents || 0) / 100).toFixed(2);
}

export function formatCurrency(cents) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format((Number(cents || 0)) / 100);
}