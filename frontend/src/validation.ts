export type ParsedNumber = { value: number } | { error: string };

// Number() alone would also accept '', '0x10' and 'Infinity'.
const DECIMAL_NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

export function parseNumber(text: string): ParsedNumber {
  // Some phone keyboards offer only a comma as the decimal separator.
  const normalized = text.trim().replace(',', '.');
  if (normalized === '') return { error: 'Enter a number.' };
  if (!DECIMAL_NUMBER.test(normalized)) {
    return { error: 'Enter a valid number, for example 12.5.' };
  }

  const value = Number(normalized);
  if (!Number.isFinite(value)) return { error: 'This number is too large.' };

  // Number('1e-400') silently becomes 0, although its digits are not all zero.
  const [digits] = normalized.toLowerCase().split('e');
  if (value === 0 && /[1-9]/.test(digits)) return { error: 'This number is too close to zero.' };

  return { value };
}
