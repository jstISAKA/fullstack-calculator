import type { Operation } from './operations';

export interface CalculateRequest {
  operation: Operation;
  a: number;
  b?: number;
}

const TIMEOUT_MS = 10_000;
const UNREACHABLE = 'Cannot reach the calculator server. Check that it is running and try again.';

const ERROR_MESSAGES: Record<string, string> = {
  DIVISION_BY_ZERO: 'Cannot divide by zero.',
  NEGATIVE_SQRT: 'A negative number has no real square root.',
  OVERFLOW: 'The result is too large to calculate.',
  UNDEFINED_RESULT: 'This calculation has no real result.',
};

/** Returns the raw result, or throws an Error whose message can be shown to the user. */
export async function calculate(request: CalculateRequest): Promise<number> {
  let body;
  try {
    const response = await fetch('/api/v1/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request), // Leaves out b when it is undefined.
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // A proxy in front of a stopped backend answers with something other than JSON.
    body = await response.json();
  } catch {
    throw new Error(UNREACHABLE);
  }

  if (typeof body?.result === 'number') return body.result;
  if (body?.error?.code) {
    throw new Error(ERROR_MESSAGES[body.error.code] ?? `Request failed: ${body.error.message}`);
  }
  throw new Error(UNREACHABLE);
}
