import { describe, expect, it } from 'vitest';
import { parseNumber } from './validation';

describe('parseNumber', () => {
  it.each([
    ['0', 0],
    ['-3', -3],
    [' 12.5 ', 12.5],
    ['.5', 0.5],
    ['1,5', 1.5],
    ['2e-7', 2e-7],
    ['0e5', 0],
  ])('accepts %j', (text, value) => {
    expect(parseNumber(text)).toEqual({ value });
  });

  it.each([
    ['', 'Enter a number.'],
    ['   ', 'Enter a number.'],
    ['abc', 'Enter a valid number, for example 12.5.'],
    ['12px', 'Enter a valid number, for example 12.5.'],
    ['1,234.5', 'Enter a valid number, for example 12.5.'],
    ['0x10', 'Enter a valid number, for example 12.5.'],
    ['Infinity', 'Enter a valid number, for example 12.5.'],
    ['1e400', 'This number is too large.'],
    ['1e-400', 'This number is too close to zero.'],
  ])('rejects %j', (text, error) => {
    expect(parseNumber(text)).toEqual({ error });
  });
});
