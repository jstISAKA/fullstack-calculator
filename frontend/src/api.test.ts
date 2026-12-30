import { afterEach, expect, it, vi } from 'vitest';
import { calculate } from './api';

const UNREACHABLE = 'Cannot reach the calculator server. Check that it is running and try again.';

afterEach(() => vi.unstubAllGlobals());

function stubFetch(response: Response | Error) {
  const fetchMock = vi.fn(async (_url: string, _options: RequestInit) => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

it('sends the request as JSON and returns the raw result', async () => {
  const fetchMock = stubFetch(Response.json({ result: 0.30000000000000004 }));

  await expect(calculate({ operation: 'add', a: 0.1, b: 0.2 })).resolves.toBe(0.30000000000000004);

  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toBe('/api/v1/calculate');
  expect(options.method).toBe('POST');
  expect(JSON.parse(options.body as string)).toEqual({ operation: 'add', a: 0.1, b: 0.2 });
});

it('returns a zero result', async () => {
  stubFetch(Response.json({ result: 0 }));
  await expect(calculate({ operation: 'add', a: 0, b: 0 })).resolves.toBe(0);
});

it('translates known API errors', async () => {
  const error = { code: 'DIVISION_BY_ZERO', message: 'division by zero' };
  stubFetch(Response.json({ error }, { status: 422 }));
  await expect(calculate({ operation: 'divide', a: 1, b: 0 })).rejects.toThrow('Cannot divide by zero.');
});

it('shows the server message for other API errors', async () => {
  const error = { code: 'MISSING_OPERAND', message: 'missing number: b' };
  stubFetch(Response.json({ error }, { status: 400 }));
  await expect(calculate({ operation: 'add', a: 1 })).rejects.toThrow('Request failed: missing number: b');
});

it.each([
  ['the network fails', new TypeError('Failed to fetch')],
  // This is what the Vite proxy returns while the backend is down.
  ['the response is not JSON', new Response('', { status: 500 })],
  ['the JSON is not from the API', Response.json({ hello: 'world' })],
])('reports an unreachable server when %s', async (_name, response) => {
  stubFetch(response);
  await expect(calculate({ operation: 'add', a: 1, b: 2 })).rejects.toThrow(UNREACHABLE);
});
