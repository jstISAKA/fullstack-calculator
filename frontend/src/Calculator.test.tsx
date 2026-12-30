import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { calculate } from './api';
import { Calculator } from './Calculator';

vi.mock('./api');
const calculateMock = vi.mocked(calculate);

beforeEach(() => {
  calculateMock.mockReset();
  render(<Calculator />);
});
afterEach(cleanup);

const button = (name: string) => screen.getByRole('button', { name });
const display = () => screen.getByRole('status').textContent;

async function click(...names: string[]) {
  for (const name of names) await userEvent.click(button(name));
}

it('calculates with the buttons', async () => {
  calculateMock.mockResolvedValue(0.30000000000000004);
  await click('0', 'Decimal point', '1', 'Add', '0', 'Decimal point', '2', 'Equals');

  expect(calculateMock).toHaveBeenCalledWith({ operation: 'add', a: 0.1, b: 0.2 });
  expect(display()).toBe('0.1 + 0.2 =0.3');
});

it('sends no request when the second number is missing', async () => {
  await click('5', 'Add', 'Equals');
  expect(calculateMock).not.toHaveBeenCalled();
});

it.each([
  ['+', 'add'],
  ['-', 'subtract'],
  ['*', 'multiply'],
  ['/', 'divide'],
])('calculates with the keyboard: %s', async (key, operation) => {
  calculateMock.mockResolvedValue(42);
  await userEvent.keyboard(`12${key}3.5{Enter}`);

  expect(calculateMock).toHaveBeenCalledWith({ operation, a: 12, b: 3.5 });
  expect(display()).toContain('42');
});

it('supports Backspace and Escape', async () => {
  await userEvent.keyboard('123{Backspace}');
  expect(display()).toBe('12');
  await userEvent.keyboard('{Escape}');
  expect(display()).toBe('0');
});

it('uses Enter as equals even when another button has the focus', async () => {
  calculateMock.mockResolvedValue(8);
  await click('5', 'Add', '3');
  await userEvent.keyboard('{Enter}');
  expect(calculateMock).toHaveBeenCalledWith({ operation: 'add', a: 5, b: 3 });
});

it('ignores browser shortcuts', async () => {
  await userEvent.keyboard('{Control>}5{/Control}');
  expect(display()).toBe('0');
});

it('disables the keys while the request is running', async () => {
  let finish!: (value: number) => void;
  calculateMock.mockReturnValue(new Promise((resolve) => (finish = resolve)));

  await userEvent.keyboard('5+3{Enter}');
  for (const key of screen.getAllByRole('button')) {
    expect(key.getAttribute('aria-disabled')).toBe('true');
  }

  await click('7', 'Equals');
  expect(calculateMock).toHaveBeenCalledTimes(1);

  finish(8);
  await screen.findByText('8', { selector: '.value' });
  expect(button('Equals').getAttribute('aria-disabled')).toBe('false');
});

it('keeps keys that are typed while a request is running', async () => {
  const slowly = (value: number) => new Promise<number>((resolve) => setTimeout(resolve, 50, value));
  calculateMock.mockReturnValueOnce(slowly(5)).mockReturnValueOnce(slowly(225));

  await userEvent.keyboard('2+3*45{Enter}');
  await screen.findByText('225');

  expect(calculateMock).toHaveBeenNthCalledWith(1, { operation: 'add', a: 2, b: 3 });
  expect(calculateMock).toHaveBeenNthCalledWith(2, { operation: 'multiply', a: 5, b: 45 });
});

it('drops the waiting keys after an error, so that the message stays visible', async () => {
  let fail!: (error: Error) => void;
  calculateMock.mockReturnValue(new Promise((_, reject) => (fail = reject)));

  await userEvent.keyboard('5/0*45');
  fail(new Error('Cannot divide by zero.'));

  expect((await screen.findByRole('alert')).textContent).toBe('Cannot divide by zero.');
});

it('shows request errors and starts clean with a digit', async () => {
  calculateMock.mockRejectedValue(new Error('Cannot reach the calculator server.'));
  await userEvent.keyboard('5+3{Enter}');
  expect(screen.getByRole('alert').textContent).toBe('Cannot reach the calculator server.');

  await click('7');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(display()).toBe('7');
});
