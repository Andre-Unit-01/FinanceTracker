// Formatting is presentation-only: components pass a value and receive display text.
// The shared formatter keeps USD display consistent across dashboard, ledger, and budgets.
const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatMoney = (value) =>
  usdFormatter.format(Number.isFinite(Number(value)) ? Number(value) : 0);
