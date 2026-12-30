import { expect, it } from 'vitest';
import { formatNumber } from './format';

it.each([
  ['hides float64 noise', 0.1 + 0.2, '0.3'],
  ['keeps zero', 0, '0'],
  ['keeps very small numbers', 1e-200, '1e-200'],
  ['keeps the smallest float64', Number.MIN_VALUE, '5e-324'],
  ['keeps very large numbers', 1e200, '1e+200'],
  ['does not round the largest float64 to infinity', Number.MAX_VALUE, '1.7976931348623157e+308'],
  ['keeps every digit of a safe integer', 9007199254740991, '9007199254740991'],
  ['limits repeating decimals', 1 / 3, '0.333333333333333'],
])('%s', (_name, value, expected) => {
  expect(formatNumber(value)).toBe(expected);
});
