import { FirebaseError } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as endSession,
  type User,
} from 'firebase/auth';
import { onScopeDispose, readonly, ref, type Ref } from 'vue';

import { blogConfigured, firebaseApp } from '@/plugins/firebase';

export const OWNER_EMAIL = 'panditankit1995@gmail.com';

export type OwnerState = 'loading' | 'signed-out' | 'owner' | 'not-allowed';

/** The owner changed their mind, or clicked the button twice. */
const DISMISSED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

const codeOf = (error: unknown) =>
  error instanceof FirebaseError ? error.code : 'unknown';

/** What the security rules ask of the account. They are the boundary, not this. */
const isOwner = (user: User) =>
  user.email === OWNER_EMAIL &&
  user.emailVerified &&
  user.providerData.some(
    ({ providerId }) => providerId === GoogleAuthProvider.PROVIDER_ID,
  );

/**
 * Whether the blog's owner is signed in, from a session restored on load, the
 * popup or the redirect. Any other account is signed out at once.
 *
 * signIn() and signOut() reject with the failures they don't handle, which are
 * the caller's to log.
 */
export function useOwner(): {
  state: Readonly<Ref<OwnerState>>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
} {
  const state = ref<OwnerState>('loading');

  function onUser(user: User | null) {
    if (!user) {
      // The end of a refused account's session mustn't hide why it ended.
      if (state.value !== 'not-allowed') state.value = 'signed-out';
    } else if (isOwner(user)) {
      state.value = 'owner';
    } else {
      state.value = 'not-allowed';
      endSession(getAuth(firebaseApp())).catch((error: unknown) =>
        console.error('Could not sign a refused account out', codeOf(error)),
      );
    }
  }

  if (blogConfigured()) {
    const auth = getAuth(firebaseApp());
    onScopeDispose(onAuthStateChanged(auth, onUser));
    // The account itself arrives in onUser(): only this says why there is none.
    getRedirectResult(auth).catch((error: unknown) =>
      console.error('Could not finish signing in', codeOf(error)),
    );
  } else {
    state.value = 'signed-out';
  }

  async function signIn() {
    const auth = getAuth(firebaseApp());
    const google = new GoogleAuthProvider();
    // Without this Google reuses the account that was just refused.
    google.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, google);
    } catch (error) {
      const code = codeOf(error);
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, google);
      } else if (!DISMISSED.includes(code)) {
        throw error;
      }
    }
  }

  async function signOut() {
    await endSession(getAuth(firebaseApp()));
    state.value = 'signed-out';
  }

  return { state: readonly(state), signIn, signOut };
}
