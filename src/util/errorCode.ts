interface Failure {
  code?: unknown;
  message?: unknown;
  name?: unknown;
}

/** Firebase refused a request because nobody it allows is signed in. */
const REFUSED = ['permission-denied', 'unauthenticated'];

/**
 * What to log of a failure: a code, and never a message that could hold a
 * post's content.
 */
export function errorCode(error: unknown): string {
  const { code, message, name } = (error ?? {}) as Failure;
  if (typeof code === 'string') return code;
  // The blog's own errors, such as `image-too-large`, are the code itself.
  if (typeof message === 'string' && /^[a-z]+(-[a-z]+)+$/.test(message)) {
    return message;
  }
  return typeof name === 'string' ? name : 'unknown';
}

export function sessionEnded(error: unknown): boolean {
  return REFUSED.includes(errorCode(error));
}
