export type Operation =
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'divide'
  | 'power'
  | 'sqrt'
  | 'percentage';

interface OperationInfo {
  name: string;
  labelA: string;
  /** Missing when the operation takes only one number. */
  labelB?: string;
  /** Used with 'a' and 'b' in the menu, and with real numbers in the result. */
  formula: (a: string, b: string) => string;
}

const FIRST = 'First number (a)';
const SECOND = 'Second number (b)';

export const OPERATIONS: Record<Operation, OperationInfo> = {
  add: { name: 'Add', labelA: FIRST, labelB: SECOND, formula: (a, b) => `${a} + ${b}` },
  subtract: { name: 'Subtract', labelA: FIRST, labelB: SECOND, formula: (a, b) => `${a} − ${b}` },
  multiply: { name: 'Multiply', labelA: FIRST, labelB: SECOND, formula: (a, b) => `${a} × ${b}` },
  divide: { name: 'Divide', labelA: FIRST, labelB: SECOND, formula: (a, b) => `${a} ÷ ${b}` },
  power: { name: 'Power', labelA: 'Base (a)', labelB: 'Exponent (b)', formula: (a, b) => `${a} ^ ${b}` },
  sqrt: { name: 'Square root', labelA: 'Number (a)', formula: (a) => `√${a}` },
  percentage: {
    name: 'Percentage',
    labelA: 'Percent (a)',
    labelB: 'Of number (b)',
    formula: (a, b) => `${a}% of ${b}`,
  },
};
