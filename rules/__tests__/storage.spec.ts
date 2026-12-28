import { readFileSync } from 'node:fs';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  deleteObject,
  getBytes,
  listAll,
  ref,
  uploadBytes,
  type FirebaseStorage,
} from 'firebase/storage';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const OWNER_EMAIL = 'panditankit1995@gmail.com';

interface Token {
  email?: string;
  verified?: boolean;
  provider?: 'google.com' | 'password';
}
const MB = 1024 * 1024;
const FILE = 'blog/p1/a.webp';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-blog',
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
});
afterAll(() => env.cleanup());

const signedIn = (
  uid: string,
  { email = OWNER_EMAIL, verified = true, provider = 'google.com' }: Token = {},
) =>
  env
    .authenticatedContext(uid, {
      email,
      email_verified: verified,
      firebase: { sign_in_provider: provider },
    })
    .storage() as unknown as FirebaseStorage;

const owner = () => signedIn('owner');
const anonymous = () =>
  env.unauthenticatedContext().storage() as unknown as FirebaseStorage;

const strangers: [string, () => FirebaseStorage][] = [
  ['an anonymous visitor', anonymous],
  [
    'another Google account',
    () => signedIn('other', { email: 'someone@gmail.com' }),
  ],
  [
    "the owner's address, not verified",
    () => signedIn('unverified', { verified: false }),
  ],
  [
    "the owner's address with a password",
    () => signedIn('password', { provider: 'password' }),
  ],
];

const upload = (
  storage: FirebaseStorage,
  { path = FILE, size = 10, contentType = 'image/webp' } = {},
) => uploadBytes(ref(storage, path), new Uint8Array(size), { contentType });

beforeEach(async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    await upload(context.storage());
  });
});

describe('anyone but the owner', () => {
  it.each(strangers)(
    '%s can open an image, not list or change any',
    async (_, as) => {
      const storage = as();
      const bytes = await assertSucceeds(getBytes(ref(storage, FILE)));
      expect(bytes.byteLength).toBe(10);
      // A list would show a draft's images to anyone who knows its id.
      await assertFails(listAll(ref(storage, 'blog/p1')));
      await assertFails(upload(storage));
      await assertFails(upload(storage, { path: 'blog/p1/new.webp' }));
      await assertFails(deleteObject(ref(storage, FILE)));
    },
  );
});

describe('the owner', () => {
  it('can write a 1 MB image, and replace it', async () => {
    const image = { path: 'blog/p1/b.webp', size: MB };
    await assertSucceeds(upload(owner(), image));
    await assertSucceeds(upload(owner(), image));
  });

  it('can write a JPEG, which Safari makes', async () => {
    await assertSucceeds(
      upload(owner(), { path: 'blog/p1/a.jpg', contentType: 'image/jpeg' }),
    );
  });

  it('can list and delete the images of a post', async () => {
    // A folder of its own, since the other tests leave their files behind.
    const path = 'blog/listed/a.webp';
    await upload(owner(), { path });
    const { items } = await assertSucceeds(
      listAll(ref(owner(), 'blog/listed')),
    );
    expect(items.map((item) => item.fullPath)).toEqual([path]);
    await assertSucceeds(deleteObject(ref(owner(), path)));
    await expect(getBytes(ref(owner(), path))).rejects.toThrow(
      'object-not-found',
    );
  });

  it.each([
    ['an image over 10 MB', { size: 10 * MB + 1 }],
    ['a page', { contentType: 'text/html' }],
    ['a type that only holds the word', { contentType: 'text/image/webp' }],
    ['a file outside blog/', { path: 'other/p1/a.webp' }],
    ['a file beside the post folders', { path: 'blog/a.webp' }],
    ['a file in a deeper folder', { path: 'blog/p1/x/a.webp' }],
  ])("can't write %s", async (_, file) => {
    await assertFails(upload(owner(), file));
  });
});

it('refuses reads outside blog/', async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    await upload(context.storage(), {
      path: 'other/p1/a.webp',
    });
  });
  await assertFails(getBytes(ref(anonymous(), 'other/p1/a.webp')));
});
