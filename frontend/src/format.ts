// A float64 is reliable up to 15 significant digits.
const SIGNIFICANT_DIGITS = 15;

/** Formats a number for display only. The original value is never changed. */
export function formatNumber(value: number): string {
  if (Number.isSafeInteger(value)) return String(value);

  // Significant digits, unlike fixed decimal places, never turn a small number into 0.
  const rounded = Number(value.toPrecision(SIGNIFICANT_DIGITS));

  // Rounding up the largest float64 would give Infinity.
  return String(Number.isFinite(rounded) ? rounded : value);
}
