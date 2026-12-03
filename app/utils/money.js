export function formatMoney(amount, currencyCode) {
  const value = Number.parseFloat(amount);
  if (Number.isNaN(value)) return String(amount ?? "");
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currencyCode} ${value.toFixed(2)}`;
  }
}