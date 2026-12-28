import { FirebaseError } from 'firebase/app';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, type EffectScope } from 'vue';

import { OWNER_EMAIL, useOwner } from '@/composables/useOwner';

const auth = vi.hoisted(() => ({ name: 'auth' }));
const sdk = vi.hoisted(() => ({
  getAuth: vi.fn(),
  getRedirectResult: vi.fn(),
  onAuthStateChanged: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
  signOut: vi.fn(),
}));
const blogConfigured = vi.hoisted(() => vi.fn());

vi.mock('firebase/auth', () => ({
  ...sdk,
  GoogleAuthProvider: class {
    static PROVIDER_ID = 'google.com';
    parameters = {};
    setCustomParameters(parameters: object) {
      this.parameters = parameters;
    }
  },
}));
vi.mock('@/plugins/firebase', () => ({
  blogConfigured,
  firebaseApp: () => {
    if (!blogConfigured()) throw new Error('blog-not-configured');
    return { name: 'app' };
  },
}));

const account = (over: object = {}) => ({
  email: OWNER_EMAIL,
  emailVerified: true,
  providerData: [{ providerId: 'google.com' }],
  ...over,
});

const failure = (code: string) =>
  new FirebaseError(code, `${code}: ${OWNER_EMAIL}`);

const unsubscribe = vi.fn();
let scope: EffectScope;
const consoleError = vi.spyOn(console, 'error');

const use = () => scope.run(() => useOwner())!;

/** What Firebase says when a session is restored, starts or ends. */
type Listener = (user: object | null) => void;
const report: Listener = (user) => {
  const listen = sdk.onAuthStateChanged.mock.lastCall?.[1] as Listener;
  listen(user);
};

beforeEach(() => {
  scope = effectScope();
  consoleError.mockImplementation(() => {});
  blogConfigured.mockReturnValue(true);
  sdk.getAuth.mockReturnValue(auth);
  sdk.onAuthStateChanged.mockReturnValue(unsubscribe);
  sdk.getRedirectResult.mockResolvedValue(null);
  sdk.signInWithPopup.mockResolvedValue({});
  sdk.signInWithRedirect.mockResolvedValue(undefined);
  sdk.signOut.mockResolvedValue(undefined);
});

afterEach(() => {
  scope.stop();
  vi.resetAllMocks();
});

describe('the signed-in account', () => {
  it('is loading until Firebase answers', () => {
    const { state } = use();
    expect(state.value).toBe('loading');
    report(null);
    expect(state.value).toBe('signed-out');
  });

  it('is the owner with the verified Google account', () => {
    const { state } = use();
    report(account());
    expect(state.value).toBe('owner');
    expect(sdk.signOut).not.toHaveBeenCalled();
  });

  it.each([
    ['another account', { email: 'someone@gmail.com' }],
    ['an unverified email', { emailVerified: false }],
    ['another provider', { providerData: [{ providerId: 'password' }] }],
    ['no email', { email: null }],
    ['another spelling of the email', { email: OWNER_EMAIL.toUpperCase() }],
  ])('is signed out at once with %s', (_, over) => {
    const { state } = use();
    report(account(over));
    expect(state.value).toBe('not-allowed');
    expect(sdk.signOut).toHaveBeenCalledExactlyOnceWith(auth);
    // The sign-out it asked for must not hide why.
    report(null);
    expect(state.value).toBe('not-allowed');
  });

  it('can be the owner after another account was refused', () => {
    const { state } = use();
    report(account({ email: 'someone@gmail.com' }));
    report(null);
    report(account());
    expect(state.value).toBe('owner');
    report(null);
    expect(state.value).toBe('signed-out');
  });

  it('stays refused when signing it out fails, and logs the code only', async () => {
    sdk.signOut.mockRejectedValue(failure('auth/network-request-failed'));
    const { state } = use();
    report(account({ email: 'someone@gmail.com' }));
    await vi.waitFor(() => expect(consoleError).toHaveBeenCalledOnce());
    expect(consoleError.mock.lastCall).toContain('auth/network-request-failed');
    expect(JSON.stringify(consoleError.mock.lastCall)).not.toContain('@');
    expect(state.value).toBe('not-allowed');
  });

  it('stops being watched with the component', () => {
    use();
    expect(unsubscribe).not.toHaveBeenCalled();
    scope.stop();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });
});

describe('signIn', () => {
  it('opens a popup that asks which Google account', async () => {
    await use().signIn();
    expect(sdk.signInWithPopup).toHaveBeenCalledExactlyOnceWith(
      auth,
      expect.objectContaining({ parameters: { prompt: 'select_account' } }),
    );
    expect(sdk.signInWithRedirect).not.toHaveBeenCalled();
  });

  it('goes to Google in the same tab when the popup is blocked', async () => {
    sdk.signInWithPopup.mockRejectedValue(failure('auth/popup-blocked'));
    await use().signIn();
    expect(sdk.signInWithRedirect).toHaveBeenCalledExactlyOnceWith(
      auth,
      sdk.signInWithPopup.mock.lastCall?.[1],
    );
  });

  it.each(['auth/popup-closed-by-user', 'auth/cancelled-popup-request'])(
    'does nothing on %s',
    async (code) => {
      sdk.signInWithPopup.mockRejectedValue(failure(code));
      await expect(use().signIn()).resolves.toBeUndefined();
      expect(sdk.signInWithRedirect).not.toHaveBeenCalled();
      expect(consoleError).not.toHaveBeenCalled();
    },
  );

  it('rejects with any other failure', async () => {
    const error = failure('auth/network-request-failed');
    sdk.signInWithPopup.mockRejectedValue(error);
    await expect(use().signIn()).rejects.toBe(error);
    expect(sdk.signInWithRedirect).not.toHaveBeenCalled();
  });
});

describe('the return from Google', () => {
  it('is picked up', () => {
    use();
    expect(sdk.getRedirectResult).toHaveBeenCalledExactlyOnceWith(auth);
  });

  it('logs the code only when it failed', async () => {
    sdk.getRedirectResult.mockRejectedValue(
      failure('auth/unauthorized-domain'),
    );
    use();
    await vi.waitFor(() => expect(consoleError).toHaveBeenCalledOnce());
    expect(consoleError.mock.lastCall).toContain('auth/unauthorized-domain');
    expect(JSON.stringify(consoleError.mock.lastCall)).not.toContain('@');
  });
});

describe('signOut', () => {
  it('signs the owner out', async () => {
    const { state, signOut } = use();
    report(account());
    await signOut();
    expect(sdk.signOut).toHaveBeenCalledExactlyOnceWith(auth);
    expect(state.value).toBe('signed-out');
  });

  it('rejects when it fails, and the owner is still signed in', async () => {
    const error = failure('auth/network-request-failed');
    sdk.signOut.mockRejectedValue(error);
    const { state, signOut } = use();
    report(account());
    await expect(signOut()).rejects.toBe(error);
    expect(state.value).toBe('owner');
  });
});

describe('without the Firebase config', () => {
  beforeEach(() => blogConfigured.mockReturnValue(false));

  it('is signed out and asks Firebase nothing', () => {
    expect(use().state.value).toBe('signed-out');
    expect(sdk.getAuth).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('cannot sign in', async () => {
    await expect(use().signIn()).rejects.toThrow('blog-not-configured');
  });
});
