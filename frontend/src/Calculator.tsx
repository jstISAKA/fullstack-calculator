import { useRef, useState, type FormEvent } from 'react';
import { calculate } from './api';
import { formatNumber } from './format';
import { NumberField } from './NumberField';
import { OPERATIONS, type Operation } from './operations';
import { parseNumber } from './validation';

type Outcome =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; expression: string; result: number }
  | { status: 'error'; message: string };

export function Calculator() {
  const [operation, setOperation] = useState<Operation>('add');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [errors, setErrors] = useState<{ a?: string; b?: string }>({});
  const [outcome, setOutcome] = useState<Outcome>({ status: 'idle' });
  const inputA = useRef<HTMLInputElement>(null);
  const inputB = useRef<HTMLInputElement>(null);

  const { labelA, labelB, formula } = OPERATIONS[operation];
  const isLoading = outcome.status === 'loading';

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const parsedA = parseNumber(a);
    const parsedB = labelB ? parseNumber(b) : undefined;
    const errorA = 'error' in parsedA ? parsedA.error : undefined;
    const errorB = parsedB && 'error' in parsedB ? parsedB.error : undefined;
    setErrors({ a: errorA, b: errorB });

    if ('error' in parsedA || (parsedB && 'error' in parsedB)) {
      setOutcome({ status: 'idle' });
      (errorA ? inputA : inputB).current?.focus();
      return;
    }

    const valueA = parsedA.value;
    const valueB = parsedB?.value;
    setOutcome({ status: 'loading' });
    try {
      const result = await calculate({ operation, a: valueA, b: valueB });
      const expression = formula(formatOperand(valueA), formatOperand(valueB ?? 0));
      setOutcome({ status: 'success', expression, result });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong.';
      setOutcome({ status: 'error', message });
    }
  }

  return (
    <main className="calculator">
      <h1>Calculator</h1>

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="operation">Operation</label>
          <select
            id="operation"
            value={operation}
            onChange={(event) => {
              setOperation(event.target.value as Operation);
              setErrors({});
            }}
          >
            {Object.entries(OPERATIONS).map(([value, info]) => (
              <option key={value} value={value}>
                {info.name}: {info.formula('a', 'b')}
              </option>
            ))}
          </select>
        </div>

        <NumberField
          name="a"
          label={labelA}
          value={a}
          error={errors.a}
          inputRef={inputA}
          onChange={(value) => {
            setA(value);
            setErrors({ ...errors, a: undefined });
          }}
        />
        {labelB && (
          <NumberField
            name="b"
            label={labelB}
            value={b}
            error={errors.b}
            inputRef={inputB}
            onChange={(value) => {
              setB(value);
              setErrors({ ...errors, b: undefined });
            }}
          />
        )}

        <button type="submit" className="submit" disabled={isLoading}>
          {isLoading ? 'Calculating…' : 'Calculate'}
        </button>
      </form>

      <section className="outcome" aria-label="Result">
        {/* Always rendered, so that screen readers announce changes inside it. */}
        <output>
          {outcome.status === 'idle' && <span className="hint">The result appears here.</span>}
          {outcome.status === 'success' && (
            <>
              <span className="expression">{outcome.expression} =</span>
              <span className="result">{formatNumber(outcome.result)}</span>
            </>
          )}
        </output>
        {outcome.status === 'error' && (
          <p role="alert" className="error">
            {outcome.message}
          </p>
        )}
      </section>
    </main>
  );
}

// Parentheses avoid confusing expressions such as "5 − -3" or "-2 ^ 2".
function formatOperand(value: number): string {
  const text = formatNumber(value);
  return value < 0 ? `(${text})` : text;
}
