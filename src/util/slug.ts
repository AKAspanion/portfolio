/** Slugs that are pages of the blog itself. */
export const RESERVED_SLUGS: readonly string[] = ['manage'];
export const MAX_SLUG_LENGTH = 100;
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const TAG_PATTERN = /^[a-z0-9-]{1,30}$/;

const trimHyphens = (value: string) => value.replace(/^-|-$/g, '');

/** A slug for the title, or one from the post's id when the title has none. */
export function slugify(title: string, id: string): string {
  const words = title
    .normalize('NFKD')
    // The accents NFKD split from their letters, and apostrophes.
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  const slug = trimHyphens(trimHyphens(words).slice(0, MAX_SLUG_LENGTH));
  if (isValidSlug(slug)) return slug;
  return `post-${id.slice(0, 6).toLowerCase()}`;
}

export function isValidSlug(slug: string): boolean {
  return (
    slug.length <= MAX_SLUG_LENGTH &&
    SLUG_PATTERN.test(slug) &&
    !RESERVED_SLUGS.includes(slug)
  );
}
