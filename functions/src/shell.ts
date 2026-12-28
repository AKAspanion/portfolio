// The page the function fills: app.html, as the build wrote it for the live
// site, so it always names the JavaScript files that are deployed.
import { SITE_URL } from '@/util/seo';

/** Hosting answers 301 to /app, so the fetch follows redirects. */
export const SHELL_URL = 'https://spanion.in/app.html';
export const SHELL_TIMEOUT_MS = 3000;
export const SHELL_MAX_BYTES = 262144;
export const SHELL_TTL_MS = 60000;

const SEO_START = '<!-- seo:start -->';
const SEO_END = '<!-- seo:end -->';
const APP = '<div id="app"></div>';

/** A failure with a code that says why, for the log. */
class Failure extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/** What to log of an error: its code or its name, never its message. */
export function errorCode(error: unknown): string | number {
  if (!(error instanceof Error)) return 'unknown';
  const { code } = error as { code?: unknown };
  if (typeof code === 'string' || typeof code === 'number') return code;
  // fetch() puts the network's own error in the cause.
  return error.cause instanceof Error ? errorCode(error.cause) : error.name;
}

/** The work's result, or a failure once the time is up, which also aborts it. */
export async function withDeadline<T>(
  ms: number,
  work: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Failure('deadline-exceeded'));
      controller.abort();
    }, ms);
  });
  try {
    return await Promise.race([work(controller.signal), late]);
  } finally {
    clearTimeout(timer);
  }
}

export function hasMarkers(shell: string): boolean {
  const start = shell.indexOf(SEO_START);
  return start !== -1 && shell.includes(SEO_END, start);
}

/** The shell with the head in place of what is between its markers. */
export function injectHead(shell: string, headHtml: string): string {
  const start = shell.indexOf(SEO_START) + SEO_START.length;
  const end = shell.indexOf(SEO_END, start);
  return `${shell.slice(0, start)}\n${headHtml}\n${shell.slice(end)}`;
}

/** The shell with the page's HTML in #app, where Vue replaces it. */
export function injectApp(shell: string, appHtml: string): string {
  // A replacer function, so "$&" and the like in the text stay as written.
  return shell.replace(APP, () => `<div id="app">${appHtml}</div>`);
}

/** The body as text, read no further than the size cap. */
async function readBody(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) throw new Failure('no-body');
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > SHELL_MAX_BYTES) {
      await reader.cancel();
      throw new Failure('too-large');
    }
    text += decoder.decode(value, { stream: true });
  }
}

async function fetchShell(fetchFn: typeof fetch): Promise<string> {
  return withDeadline(SHELL_TIMEOUT_MS, async (signal) => {
    const response = await fetchFn(SHELL_URL, { signal });
    // A redirect must not put another host's page on this site.
    const { url } = response;
    const isOurs = URL.canParse(url) && new URL(url).origin === SITE_URL;
    if (!isOurs || !response.ok) {
      await response.body?.cancel();
      throw new Failure(isOurs ? `http-${response.status}` : 'other-origin');
    }
    const shell = await readBody(response);
    if (!hasMarkers(shell) || !shell.includes(APP)) {
      throw new Failure('not-the-shell');
    }
    return shell;
  });
}

/**
 * Keeps a good shell for a minute, and as long as it takes while fetching a
 * new one fails. getShell() gives null when there has never been a good one.
 */
export function createShellCache(
  fetchFn: typeof fetch,
  now: () => number,
): { getShell: () => Promise<string | null> } {
  let good: { shell: string; at: number } | undefined;
  let pending: Promise<string | null> | undefined;

  async function refresh() {
    try {
      const shell = await fetchShell(fetchFn);
      good = { shell, at: now() };
    } catch (error) {
      console.error('seo: shell', errorCode(error));
    } finally {
      pending = undefined;
    }
    return good?.shell ?? null;
  }

  return {
    getShell() {
      if (good && now() - good.at < SHELL_TTL_MS) {
        return Promise.resolve(good.shell);
      }
      // Requests that arrive together share one fetch.
      return (pending ??= refresh());
    },
  };
}
