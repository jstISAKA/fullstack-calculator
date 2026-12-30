import type { CalculateRequest } from './api';
import { formatNumber } from './format';
import { OPERATOR_TEXT, type BinaryOperation } from './operations';

export type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
export type Key = Digit | '.' | 'sign' | 'backspace' | 'clear' | 'equals' | 'sqrt' | BinaryOperation;

interface Pending {
  request: CalculateRequest;
  /** The operation to continue with, when an operation key started the request. */
  nextOperator?: BinaryOperation;
}

export interface State {
  /** The first number, once an operation has been chosen. */
  left: number | null;
  operator: BinaryOperation | null;
  /** Text while the user types, a number for a raw result, null while waiting for the second number. */
  current: string | number | null;
  /** The small line above the current number. */
  expression: string;
  error: string | null;
  pending: Pending | null;
}

export const INITIAL_STATE: State = {
  left: null,
  operator: null,
  current: '0',
  expression: '',
  error: null,
  pending: null,
};

// Every number of up to 15 digits survives the conversion to float64.
const MAX_DIGITS = 15;

/** Returns the next state. It never calculates: it only prepares a request in `pending`. */
export function pressKey(state: State, key: Key): State {
  if (state.pending) return state;
  if (key === 'clear') return INITIAL_STATE;

  // After an error, only a new number can start a calculation.
  if (state.error !== null) return isNumberKey(key) ? typeKey(INITIAL_STATE, key) : state;
  if (isNumberKey(key)) return typeKey(state, key);

  switch (key) {
    case 'sign':
      return changeSign(state);
    case 'backspace':
      return deleteLast(state);
    case 'sqrt':
      return requestSqrt(state);
    case 'equals':
      return requestResult(state);
    default:
      return chooseOperator(state, key);
  }
}

/** Handles the answer to `pending.request`. */
export function applyResult(state: State, result: number): State {
  const nextOperator = state.pending?.nextOperator;
  if (nextOperator) return withOperator(result, nextOperator);

  // The square root of the second number replaces only that number.
  if (state.pending?.request.operation === 'sqrt' && state.left !== null && state.operator) {
    return { ...withOperator(state.left, state.operator), current: result };
  }
  return { ...INITIAL_STATE, current: result, expression: state.expression };
}

export function applyError(state: State, message: string): State {
  return { ...INITIAL_STATE, expression: state.expression, error: message };
}

/** The main line of the display. Rounding happens only here, never in the state. */
export function displayText({ current, left }: State): string {
  if (typeof current === 'string') return current;
  return formatNumber(current ?? left ?? 0);
}

function isNumberKey(key: Key): key is Digit | '.' {
  return key === '.' || /^\d$/.test(key);
}

function typeKey(state: State, key: Digit | '.'): State {
  const { current, operator } = state;
  // Typing over a finished result starts a new calculation.
  if (typeof current === 'number' && !operator) return typeKey(INITIAL_STATE, key);

  const text = typeof current === 'string' ? current : '0';
  if (key === '.') return { ...state, current: text.includes('.') ? text : `${text}.` };
  if (text.replace(/\D/g, '').length >= MAX_DIGITS) return { ...state, current: text };
  // The leading zero in "0" or "-0" gives way to the digit.
  return { ...state, current: text.replace(/^(-?)0$/, '$1') + key };
}

function changeSign(state: State): State {
  const text = String(state.current ?? '0');
  const changed = text.startsWith('-') ? text.slice(1) : `-${text}`;
  if (typeof state.current === 'number') {
    // The line above no longer describes a result with another sign.
    return { ...state, current: Number(changed), expression: state.operator ? state.expression : '' };
  }
  return { ...state, current: changed };
}

function deleteLast(state: State): State {
  if (typeof state.current !== 'string') return state;
  const text = state.current.slice(0, -1);
  return { ...state, current: text === '' || text === '-' ? '0' : text };
}

function chooseOperator(state: State, operator: BinaryOperation): State {
  if (state.current === null && state.left !== null) return withOperator(state.left, operator);
  if (state.operator) return requestResult(state, operator);
  return withOperator(Number(state.current), operator);
}

function requestResult(state: State, nextOperator?: BinaryOperation): State {
  const { left, operator, current } = state;
  if (left === null || operator === null || current === null) return state;

  const b = Number(current);
  return {
    ...state,
    expression: `${formatOperand(left)}${OPERATOR_TEXT[operator]} ${formatOperand(b)} =`,
    pending: { request: { operation: operator, a: left, b }, nextOperator },
  };
}

function requestSqrt(state: State): State {
  const a = Number(state.current ?? state.left);
  return {
    ...state,
    expression: `√${formatOperand(a)} =`,
    pending: { request: { operation: 'sqrt', a } },
  };
}

function withOperator(left: number, operator: BinaryOperation): State {
  return {
    ...INITIAL_STATE,
    left,
    operator,
    current: null,
    expression: formatOperand(left) + OPERATOR_TEXT[operator],
  };
}

// Parentheses avoid confusing expressions such as "5 − -3" or "-2 ^ 2".
function formatOperand(value: number): string {
  const text = formatNumber(value);
  return value < 0 ? `(${text})` : text;
}
