/** Operations that take two numbers. The names match the backend API. */
export type BinaryOperation = 'add' | 'subtract' | 'multiply' | 'divide' | 'power' | 'percentage';

export type Operation = BinaryOperation | 'sqrt';

/** The text between the two numbers of a calculation. */
export const OPERATOR_TEXT: Record<BinaryOperation, string> = {
  add: ' +',
  subtract: ' −',
  multiply: ' ×',
  divide: ' ÷',
  power: ' ^',
  percentage: '% of',
};
