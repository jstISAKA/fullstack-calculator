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

const operation = () => screen.getByLabelText('Operation');
const submit = () => screen.getByRole<HTMLButtonElement>('button', { name: /^Calculat/ });
const result = () => screen.getByRole('status').textContent;

it('calculates and shows the formatted result', async () => {
  calculateMock.mockResolvedValue(0.30000000000000004);

  await userEvent.type(screen.getByLabelText('First number (a)'), '0.1');
  await userEvent.type(screen.getByLabelText('Second number (b)'), '0.2');
  await userEvent.click(submit());

  expect(calculateMock).toHaveBeenCalledWith({ operation: 'add', a: 0.1, b: 0.2 });
  expect(result()).toBe('0.1 + 0.2 =0.3');
});

it('validates both fields without calling the API', async () => {
  await userEvent.type(screen.getByLabelText('Second number (b)'), 'abc');
  await userEvent.click(submit());

  expect(screen.getByText('Enter a number.')).toBeTruthy();
  expect(screen.getByText('Enter a valid number, for example 12.5.')).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByLabelText('First number (a)'));
  expect(calculateMock).not.toHaveBeenCalled();

  await userEvent.type(screen.getByLabelText('First number (a)'), '1');
  expect(screen.queryByText('Enter a number.')).toBeNull();
});

it('explains the percentage operation', async () => {
  calculateMock.mockResolvedValue(30);
  await userEvent.selectOptions(operation(), 'percentage');
  expect(screen.getByRole('option', { name: 'Percentage: a% of b' })).toBeTruthy();

  await userEvent.type(screen.getByLabelText('Percent (a)'), '20');
  await userEvent.type(screen.getByLabelText('Of number (b)'), '150');
  await userEvent.click(submit());

  expect(result()).toBe('20% of 150 =30');
});

it('uses only one number for the square root', async () => {
  calculateMock.mockResolvedValue(3);
  await userEvent.type(screen.getByLabelText('Second number (b)'), '7');
  await userEvent.selectOptions(operation(), 'sqrt');
  expect(screen.queryByLabelText(/\(b\)/)).toBeNull();

  await userEvent.type(screen.getByLabelText('Number (a)'), '9');
  await userEvent.click(submit());

  expect(calculateMock).toHaveBeenCalledWith({ operation: 'sqrt', a: 9, b: undefined });
});

it('disables the button while the request is running', async () => {
  let finish!: (value: number) => void;
  calculateMock.mockReturnValue(new Promise((resolve) => (finish = resolve)));

  await userEvent.type(screen.getByLabelText('First number (a)'), '1');
  await userEvent.type(screen.getByLabelText('Second number (b)'), '2{Enter}');
  expect(submit().disabled).toBe(true);

  await userEvent.keyboard('{Enter}');
  expect(calculateMock).toHaveBeenCalledTimes(1);

  finish(3);
  await screen.findByText('3');
  expect(submit().disabled).toBe(false);
});

it('shows request errors and lets the user try again', async () => {
  calculateMock.mockRejectedValueOnce(new Error('Cannot reach the calculator server.'));
  calculateMock.mockResolvedValueOnce(3);

  await userEvent.type(screen.getByLabelText('First number (a)'), '1');
  await userEvent.type(screen.getByLabelText('Second number (b)'), '2');
  await userEvent.click(submit());
  expect(screen.getByRole('alert').textContent).toBe('Cannot reach the calculator server.');

  await userEvent.click(submit());
  expect(screen.queryByRole('alert')).toBeNull();
  expect(result()).toBe('1 + 2 =3');
});

it('changes the sign of a number', async () => {
  const field = screen.getByLabelText<HTMLInputElement>('First number (a)');
  await userEvent.type(field, '5');

  const button = screen.getByRole('button', { name: 'Change sign of a' });
  await userEvent.click(button);
  expect(field.value).toBe('-5');
  await userEvent.click(button);
  expect(field.value).toBe('5');
});
