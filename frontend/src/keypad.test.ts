import { describe, expect, it } from 'vitest';
import { applyError, applyResult, displayText, INITIAL_STATE, pressKey, type Key, type State } from './keypad';

function press(state: State, ...keys: Key[]): State {
  return keys.reduce(pressKey, state);
}

/** 5 + 3 = 8, with the answer already received. */
function finishedCalculation(): State {
  return applyResult(press(INITIAL_STATE, '5', 'add', '3', 'equals'), 8);
}

describe('entering a number', () => {
  it.each<[string, Key[], string]>([
    ['starts at zero', [], '0'],
    ['appends digits without a leading zero', ['0', '1', '2'], '12'],
    ['allows one decimal point', ['1', '.', '5', '.', '2'], '1.52'],
    ['starts a decimal with zero', ['.', '5'], '0.5'],
    ['changes the sign after the digits', ['5', 'sign'], '-5'],
    ['changes the sign before the digits', ['sign', '5'], '-5'],
    ['changes the sign back', ['5', 'sign', 'sign'], '5'],
    ['deletes the last digit', ['1', '2', 'backspace'], '1'],
    ['deletes down to zero', ['5', 'sign', 'backspace'], '0'],
    ['clears everything', ['1', 'add', '2', 'clear'], '0'],
  ])('%s', (_name, keys, expected) => {
    expect(displayText(press(INITIAL_STATE, ...keys))).toBe(expected);
  });

  it('stops at 15 digits, which float64 can always represent', () => {
    const keys: Key[] = Array(20).fill('9');
    expect(displayText(press(INITIAL_STATE, ...keys))).toBe('9'.repeat(15));
  });

  it('allows a second number with its own sign and decimal point', () => {
    const state = press(INITIAL_STATE, '1', '.', '5', 'multiply', 'sign', '2', '.', '5', 'equals');
    expect(state.pending?.request).toEqual({ operation: 'multiply', a: 1.5, b: -2.5 });
    expect(state.expression).toBe('1.5 × (-2.5) =');
  });
});

describe('operations', () => {
  it('uses the last operation when two are pressed in a row', () => {
    const state = press(INITIAL_STATE, '5', 'add', 'multiply');
    expect(state.expression).toBe('5 ×');
    expect(press(state, '3', 'equals').pending?.request).toEqual({ operation: 'multiply', a: 5, b: 3 });
  });

  it.each<[string, Key[]]>([
    ['no operation', ['5', 'equals']],
    ['no second number', ['5', 'add', 'equals']],
  ])('sends nothing on = with %s', (_name, keys) => {
    expect(press(INITIAL_STATE, ...keys).pending).toBeNull();
  });

  it('accepts zero as the second number', () => {
    const state = press(INITIAL_STATE, '5', 'add', '0', 'equals');
    expect(state.pending?.request).toEqual({ operation: 'add', a: 5, b: 0 });
  });

  it('calculates from left to right', () => {
    let state = press(INITIAL_STATE, '2', 'add', '3', 'multiply');
    expect(state.pending?.request).toEqual({ operation: 'add', a: 2, b: 3 });

    state = applyResult(state, 5);
    expect(state.expression).toBe('5 ×');
    expect(displayText(state)).toBe('5');

    state = press(state, '4', 'equals');
    expect(state.pending?.request).toEqual({ operation: 'multiply', a: 5, b: 4 });
  });

  it('shows the meaning of a percentage', () => {
    let state = press(INITIAL_STATE, '2', '0', 'percentage');
    expect(state.expression).toBe('20% of');
    state = press(state, '1', '5', '0', 'equals');
    expect(state.expression).toBe('20% of 150 =');
  });

  it('ignores keys while a request is running', () => {
    const state = press(INITIAL_STATE, '5', 'add', '3', 'equals');
    expect(press(state, '7', 'clear', 'equals')).toBe(state);
  });
});

describe('square root', () => {
  it('applies to the number on the display', () => {
    let state = press(INITIAL_STATE, '9', 'sqrt');
    expect(state.pending?.request).toEqual({ operation: 'sqrt', a: 9 });
    state = applyResult(state, 3);
    expect(state.expression).toBe('√9 =');
    expect(displayText(state)).toBe('3');
  });

  it('can be used for the second number', () => {
    let state = press(INITIAL_STATE, '5', 'add', '9', 'sqrt');
    expect(state.pending?.request).toEqual({ operation: 'sqrt', a: 9 });
    state = applyResult(state, 3);
    expect(state.expression).toBe('5 +');
    expect(press(state, 'equals').pending?.request).toEqual({ operation: 'add', a: 5, b: 3 });
  });
});

describe('after a result', () => {
  it('starts a new calculation with a digit', () => {
    const state = press(finishedCalculation(), '7');
    expect(state).toEqual({ ...INITIAL_STATE, current: '7' });
  });

  it('continues with the result after an operation', () => {
    const state = press(finishedCalculation(), 'subtract', '2', 'equals');
    expect(state.pending?.request).toEqual({ operation: 'subtract', a: 8, b: 2 });
  });

  it('continues with the raw result, not the rounded one', () => {
    let state = applyResult(press(INITIAL_STATE, '.', '1', 'add', '.', '2', 'equals'), 0.1 + 0.2);
    expect(displayText(state)).toBe('0.3');
    state = press(state, 'multiply', '3', 'equals');
    expect(state.pending?.request.a).toBe(0.30000000000000004);
  });

  it('can change the sign of the result', () => {
    const state = press(finishedCalculation(), 'sign');
    expect(displayText(state)).toBe('-8');
    expect(state.expression).toBe('');
  });

  it('does not edit the digits of a result', () => {
    expect(displayText(press(finishedCalculation(), 'backspace'))).toBe('8');
  });
});

describe('after an error', () => {
  const failed = () => applyError(press(INITIAL_STATE, '5', 'divide', '0', 'equals'), 'Cannot divide by zero.');

  it('shows the message with the calculation that failed', () => {
    expect(failed().error).toBe('Cannot divide by zero.');
    expect(failed().expression).toBe('5 ÷ 0 =');
  });

  it('starts clean with C', () => {
    expect(press(failed(), 'clear')).toEqual(INITIAL_STATE);
  });

  it('starts clean with a digit', () => {
    expect(press(failed(), '7')).toEqual({ ...INITIAL_STATE, current: '7' });
  });

  it('ignores keys that need a number', () => {
    const state = failed();
    expect(press(state, 'add', 'equals', 'sqrt', 'sign', 'backspace')).toBe(state);
  });
});
