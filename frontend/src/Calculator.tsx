import { useEffect, useRef, useState, type ReactNode } from 'react';
import { calculate } from './api';
import { applyError, applyResult, displayText, INITIAL_STATE, pressKey, type Key, type State } from './keypad';

interface ButtonInfo {
  key: Key;
  text: ReactNode;
  /** Accessible name, for symbols that screen readers read badly. */
  label?: string;
  className?: string;
}

const BUTTONS: ButtonInfo[] = [
  { key: 'clear', text: 'C', label: 'Clear', className: 'action wide' },
  { key: 'backspace', text: '⌫', label: 'Backspace', className: 'action wide' },

  { key: 'sqrt', text: '√', label: 'Square root', className: 'action' },
  { key: 'power', text: <span>x<sup>y</sup></span>, label: 'Power', className: 'action' },
  { key: 'percentage', text: '% of', className: 'action' },
  { key: 'divide', text: '÷', label: 'Divide', className: 'action' },

  { key: '7', text: '7' },
  { key: '8', text: '8' },
  { key: '9', text: '9' },
  { key: 'multiply', text: '×', label: 'Multiply', className: 'action' },

  { key: '4', text: '4' },
  { key: '5', text: '5' },
  { key: '6', text: '6' },
  { key: 'subtract', text: '−', label: 'Subtract', className: 'action' },

  { key: '1', text: '1' },
  { key: '2', text: '2' },
  { key: '3', text: '3' },
  { key: 'add', text: '+', label: 'Add', className: 'action' },

  { key: 'sign', text: '±', label: 'Change sign' },
  { key: '0', text: '0' },
  { key: '.', text: '.', label: 'Decimal point' },
  { key: 'equals', text: '=', label: 'Equals', className: 'equals' },
];

const KEYBOARD: Record<string, Key> = {
  '.': '.',
  ',': '.', // The decimal key on many European keyboards.
  '+': 'add',
  '-': 'subtract',
  '*': 'multiply',
  '/': 'divide',
  Enter: 'equals',
  Backspace: 'backspace',
  Escape: 'clear',
};

export function Calculator() {
  const [state, setState] = useState(INITIAL_STATE);
  const isLoading = state.pending !== null;

  // Events and answers can arrive between two renders, so they read the latest state from here.
  const latestState = useRef(state);
  const waitingKeys = useRef<Key[]>([]);

  function update(next: State) {
    latestState.current = next;
    setState(next);
  }

  async function press(key: Key) {
    if (latestState.current.pending) return;

    let next = pressKey(latestState.current, key);
    update(next);

    // Usually runs once. A waiting key can start another request.
    while (next.pending) {
      try {
        next = applyResult(next, await calculate(next.pending.request));
      } catch (error) {
        waitingKeys.current = [];
        next = applyError(next, error instanceof Error ? error.message : 'Something went wrong.');
      }
      while (!next.pending && waitingKeys.current.length > 0) {
        next = pressKey(next, waitingKeys.current.shift()!);
      }
      update(next);
    }
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = /^\d$/.test(event.key) ? (event.key as Key) : KEYBOARD[event.key];
      if (!key) return;
      // Otherwise Enter would also click the focused button.
      event.preventDefault();

      // A fast typist must not lose digits while a request is running.
      if (latestState.current.pending) waitingKeys.current.push(key);
      else void press(key);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return (
    <main className="calculator">
      <h1>Calculator</h1>

      <div className="display">
        {/* Always rendered, so that screen readers announce changes inside it. */}
        <output>
          <span className="expression">{state.expression}</span>
          {state.error === null && <span className="value">{displayText(state)}</span>}
        </output>
        {state.error !== null && (
          <p role="alert" className="error">
            {state.error}
          </p>
        )}
      </div>

      <div className="keys">
        {BUTTONS.map(({ key, text, label, className }) => (
          // aria-disabled, unlike disabled, keeps the keyboard focus on the button.
          <button
            key={key}
            type="button"
            className={className}
            aria-label={label}
            aria-disabled={isLoading}
            onClick={() => press(key)}
          >
            {text}
          </button>
        ))}
      </div>
    </main>
  );
}
