// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createShellCache,
  hasMarkers,
  injectApp,
  injectHead,
  SHELL_MAX_BYTES,
  SHELL_TIMEOUT_MS,
  SHELL_TTL_MS,
  SHELL_URL,
} from '../shell';

const START = '<!-- seo:start -->';
const END = '<!-- seo:end -->';
const shell = (name = 'one') =>
  `<head>${START}<meta name="robots" content="noindex" />${END}</head>` +
  `<body><div id="app"></div><script src="/${name}.js"></script></body>`;

const FINAL_URL = 'https://spanion.in/app';

/** A response from the address the redirects ended at. */
function reply(
  body: string | ReadableStream<Uint8Array>,
  { url = FINAL_URL, status = 200 } = {},
) {
  const response = new Response(body, { status });
  Object.defineProperty(response, 'url', { value: url });
  return response;
}

const fetchFn = vi.fn<typeof fetch>();
let clock = 0;
const cache = () => createShellCache(fetchFn, () => clock);

let logged: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  clock = 1_000_000;
  logged = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  fetchFn.mockReset();
});

describe('createShellCache', () => {
  it('fetches the shell once and keeps it for a minute', async () => {
    fetchFn.mockResolvedValueOnce(reply(shell('one')));
    fetchFn.mockResolvedValueOnce(reply(shell('two')));
    const { getShell } = cache();

    expect(await getShell()).toBe(shell('one'));
    clock += SHELL_TTL_MS - 1;
    expect(await getShell()).toBe(shell('one'));
    expect(fetchFn).toHaveBeenCalledOnce();
    expect(fetchFn.mock.lastCall?.[0]).toBe(SHELL_URL);

    clock += 1;
    expect(await getShell()).toBe(shell('two'));
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(logged).not.toHaveBeenCalled();
  });

  it('fetches once for requests that arrive together', async () => {
    let answer: (response: Response) => void = () => {};
    fetchFn.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { getShell } = cache();
    const both = Promise.all([getShell(), getShell()]);
    answer(reply(shell()));
    expect(await both).toEqual([shell(), shell()]);
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it('aborts a fetch that takes over 3 s', async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | null | undefined;
    fetchFn.mockImplementation((_, init) => {
      signal = init?.signal;
      return new Promise(() => {});
    });
    const result = cache().getShell();
    await vi.advanceTimersByTimeAsync(SHELL_TIMEOUT_MS - 1);
    expect(signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(signal?.aborted).toBe(true);
    expect(await result).toBeNull();
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      'seo: shell',
      'deadline-exceeded',
    );
  });

  it('gives up on a body that goes silent', async () => {
    vi.useFakeTimers();
    fetchFn.mockResolvedValue(
      reply(
        new ReadableStream({
          start: (c) => c.enqueue(new TextEncoder().encode(shell())),
        }),
      ),
    );
    const result = cache().getShell();
    await vi.advanceTimersByTimeAsync(SHELL_TIMEOUT_MS);
    expect(await result).toBeNull();
  });

  it('stops reading a body over 256 KB', async () => {
    const chunk = new Uint8Array(64 * 1024).fill(32);
    let sent = 0;
    const cancel = vi.fn();
    fetchFn.mockResolvedValue(
      reply(
        new ReadableStream({
          start: (c) => c.enqueue(new TextEncoder().encode(shell())),
          pull(c) {
            sent += chunk.length;
            c.enqueue(chunk);
          },
          cancel,
        }),
      ),
    );
    expect(await cache().getShell()).toBeNull();
    expect(cancel).toHaveBeenCalledOnce();
    // The stream has no end: only a few chunks past the cap were asked for.
    expect(sent).toBeLessThan(SHELL_MAX_BYTES * 2);
    expect(logged).toHaveBeenCalledExactlyOnceWith('seo: shell', 'too-large');
  });

  it('takes a body of just 256 KB, counted in bytes', async () => {
    const body = shell('नमस्ते');
    const room = SHELL_MAX_BYTES - new TextEncoder().encode(body).length;
    fetchFn.mockResolvedValueOnce(reply(body + ' '.repeat(room)));
    fetchFn.mockResolvedValueOnce(reply(body + ' '.repeat(room + 1)));
    expect(await cache().getShell()).toContain('नमस्ते');
    expect(await cache().getShell()).toBeNull();
  });

  const failures: [string, () => Promise<Response>][] = [
    ['fails', () => Promise.reject(new TypeError('fetch failed'))],
    [
      'answers an error',
      () => Promise.resolve(reply(shell('bad'), { status: 500 })),
    ],
    [
      'has no start marker',
      () => Promise.resolve(reply(shell('bad').replace(START, ''))),
    ],
    [
      'has no end marker',
      () => Promise.resolve(reply(shell('bad').replace(END, ''))),
    ],
    [
      'has nowhere to put the app',
      () => Promise.resolve(reply(shell('bad').replace('id="app"', ''))),
    ],
    ...[
      'https://evil.example/app',
      'http://spanion.in/app',
      'https://spanion.in.evil.example/app',
      'https://spanion.in@evil.example/app',
      '',
    ].map((url): [string, () => Promise<Response>] => [
      `comes from ${url || 'nowhere'}`,
      () => Promise.resolve(reply(shell('bad'), { url })),
    ]),
  ];
  it.each(failures)(
    'keeps the last good copy when the shell %s',
    async (_, fail) => {
      fetchFn.mockResolvedValueOnce(reply(shell('good')));
      fetchFn.mockImplementation(fail);
      const { getShell } = cache();
      await getShell();
      clock += SHELL_TTL_MS;
      expect(await getShell()).toBe(shell('good'));
      expect(fetchFn).toHaveBeenCalledTimes(2);
      expect(logged).toHaveBeenCalledOnce();

      // With no earlier copy there is nothing to serve.
      expect(await cache().getShell()).toBeNull();
    },
  );

  it('tries again after a failure', async () => {
    fetchFn.mockRejectedValueOnce(new TypeError('fetch failed'));
    fetchFn.mockResolvedValueOnce(reply(shell()));
    const { getShell } = cache();
    expect(await getShell()).toBeNull();
    expect(await getShell()).toBe(shell());
  });
});

describe('filling the shell', () => {
  it('knows a shell with both markers, in order', () => {
    expect(hasMarkers(shell())).toBe(true);
    expect(hasMarkers(`${END}${START}`)).toBe(false);
    expect(hasMarkers(START)).toBe(false);
    expect(hasMarkers('')).toBe(false);
  });

  it('replaces what is between the markers, whatever the text holds', () => {
    const out = injectHead(shell(), "<title>$& $1 $'</title>");
    expect(out).not.toContain('noindex');
    expect(out).toContain("<title>$& $1 $'</title>");
    expect(out.indexOf(START)).toBeLessThan(out.indexOf('<title>'));
    expect(out.indexOf('<title>')).toBeLessThan(out.indexOf(END));
  });

  it('fills #app, whatever the text holds', () => {
    expect(injectApp(shell(), '<p>$& $1</p>')).toContain(
      '<div id="app"><p>$& $1</p></div>',
    );
  });
});
