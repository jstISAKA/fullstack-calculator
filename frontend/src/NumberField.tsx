import type { Ref } from 'react';

interface NumberFieldProps {
  name: 'a' | 'b';
  label: string;
  value: string;
  error?: string;
  inputRef: Ref<HTMLInputElement>;
  onChange: (value: string) => void;
}

export function NumberField({ name, label, value, error, inputRef, onChange }: NumberFieldProps) {
  const errorId = `${name}-error`;

  function changeSign() {
    onChange(value.startsWith('-') ? value.slice(1) : `-${value}`);
  }

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="number-row">
        <input
          id={name}
          ref={inputRef}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          aria-invalid={error !== undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        {/* The decimal keyboard on iPhones has no minus key. */}
        <button type="button" className="sign" aria-label={`Change sign of ${name}`} onClick={changeSign}>
          +/−
        </button>
      </div>
      {error && (
        <p id={errorId} className="error">
          {error}
        </p>
      )}
    </div>
  );
}
