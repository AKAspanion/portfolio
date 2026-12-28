import { describe, expect, it } from 'vitest';

import { isValidSlug, RESERVED_SLUGS, slugify, TAG_PATTERN } from '@/util/slug';

const ID = 'abc123xyz';

describe('slugify', () => {
  it.each([
    ['Hello, World!', 'hello-world'],
    ['Café Déjà vu', 'cafe-deja-vu'],
    ["  Don't -- panic  ", 'dont-panic'],
    ['Goa यात्रा 2026', 'goa-2026'],
  ])('turns %j into %s', (title, slug) => {
    expect(slugify(title, ID)).toBe(slug);
  });

  it('falls back to the id when no Latin letter or digit is left', () => {
    expect(slugify('नमस्ते दुनिया', ID)).toBe('post-abc123');
    expect(slugify('', 'AbC9dEfG')).toBe('post-abc9de');
  });

  it('cuts a long title without leaving a trailing hyphen', () => {
    for (const title of ['a'.repeat(150), `${'a'.repeat(99)} b`.repeat(2)]) {
      const slug = slugify(title, ID);
      expect(slug.length).toBeLessThanOrEqual(100);
      expect(slug.length).toBeGreaterThan(90);
      expect(slug).not.toMatch(/-$/);
      expect(isValidSlug(slug)).toBe(true);
    }
  });

  it('never gives a reserved slug', () => {
    expect(RESERVED_SLUGS).toEqual(['manage']);
    expect(slugify('Manage', ID)).not.toBe('manage');
    expect(isValidSlug(slugify('Manage', ID))).toBe(true);
  });
});

describe('isValidSlug', () => {
  it.each(['manage', 'Hello', 'a--b', '-a', 'a-', '', 'a\n', 'a'.repeat(101)])(
    'refuses %j',
    (slug) => {
      expect(isValidSlug(slug)).toBe(false);
    },
  );

  it.each(['my-trip-2026', 'a', 'a'.repeat(100), 'manage-x'])(
    'accepts %s',
    (slug) => {
      expect(isValidSlug(slug)).toBe(true);
    },
  );
});

describe('TAG_PATTERN', () => {
  it('takes 1 to 30 lower-case letters, digits and hyphens', () => {
    for (const tag of ['a', 'web-dev', '2026', 'a'.repeat(30)]) {
      expect(TAG_PATTERN.test(tag), tag).toBe(true);
    }
    for (const tag of ['', 'Trip!', 'Goa', 'a b', 'a'.repeat(31)]) {
      expect(TAG_PATTERN.test(tag), tag).toBe(false);
    }
  });
});
