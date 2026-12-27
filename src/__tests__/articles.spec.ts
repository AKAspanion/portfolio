import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { content } from '@/content';
import { projectPages } from '@/projects';

const root = resolve(__dirname, '../..');
const publicPath = (src: string) => resolve(root, `public${src}`);
const slugs = projectPages.map((page) => page.slug);

/** The first six projects are larger, so their articles are longer. */
const LONGER = [
  'ui-neumorphism',
  'dinos-adventure',
  'flashcards',
  'task-manager',
  'beautiful-weather',
  'splitify',
];

const read = (slug: string) => {
  const file = resolve(root, `src/content/projects/${slug}.md`);
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
};

/** The words a visitor reads: no code blocks, no images. */
const prose = (source: string) =>
  source.replace(/^```[\s\S]*?^```$/gm, '').replace(/^!\[.*$/gm, '');

const wordCount = (text: string) =>
  text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

const sentences = (source: string) =>
  prose(source)
    .split(/(?<=[.!?:])\s+|\n{2,}/)
    .map((sentence) => sentence.replace(/\s+/g, ' ').trim().toLowerCase())
    .filter((sentence) => wordCount(sentence) >= 8);

/** Width and height from a WebP file's header. */
function webpSize(file: string): { width: number; height: number } {
  const data = readFileSync(file);
  const kind = data.toString('latin1', 12, 16);
  if (kind === 'VP8X')
    return {
      width: data.readUIntLE(24, 3) + 1,
      height: data.readUIntLE(27, 3) + 1,
    };
  if (kind === 'VP8L') {
    const bits = data.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return {
    width: data.readUInt16LE(26) & 0x3fff,
    height: data.readUInt16LE(28) & 0x3fff,
  };
}

describe.each(slugs)('the %s article', (slug) => {
  const source = read(slug);
  const [least, most] = LONGER.includes(slug) ? [600, 900] : [350, 600];

  it(`has ${least} to ${most} words`, () => {
    const words = wordCount(prose(source));
    expect(words).toBeGreaterThanOrEqual(least);
    expect(words).toBeLessThanOrEqual(most);
  });

  it('has at least three sections and leaves the h1 to the page', () => {
    const headings = prose(source).match(/^#+ .+$/gm) ?? [];
    expect(
      headings.filter((line) => line.startsWith('## ')).length,
    ).toBeGreaterThanOrEqual(3);
    expect(headings.filter((line) => line.startsWith('# '))).toEqual([]);
  });

  it('holds no email address, key or account id', () => {
    expect(source).not.toBe('');
    expect(source).not.toMatch(/[\w.+-]+@[\w-]+\.\w+/);
    expect(source).not.toMatch(/iam\.gserviceaccount\.com|ca-pub-|AIza/);
  });

  it('names only images that exist, each with alt text', () => {
    expect(source).not.toBe('');
    for (const [, alt, src] of source.matchAll(/!\[(.*?)\]\((.*?)\)/g)) {
      expect(alt, src).not.toBe('');
      expect(existsSync(publicPath(src ?? '')), src).toBe(true);
    }
  });
});

describe('the project pages', () => {
  it('share no sentence of eight words or more', () => {
    const seen = new Map<string, string>();
    for (const slug of slugs) {
      for (const sentence of new Set(sentences(read(slug)))) {
        expect(seen.get(sentence), sentence).toBeUndefined();
        seen.set(sentence, slug);
      }
    }
    expect(seen.size).toBeGreaterThan(0);
  });

  it.each(projectPages)(
    '$slug has its cover at the size given',
    ({ cover }) => {
      const file = publicPath(cover.src);
      expect(existsSync(file), cover.src).toBe(true);
      expect(webpSize(file)).toEqual({
        width: cover.width,
        height: cover.height,
      });
    },
  );
});

describe.each(Object.entries(content))(
  'project cards (%s)',
  (_locale, data) => {
    const link = (img: string) =>
      data.projects.find((project) => project.img === img)?.link;

    it('are 14, each with a page of its own', () => {
      expect(data.projects).toHaveLength(14);
      const pages = data.projects.flatMap((project) => project.page ?? []);
      expect(pages.sort()).toEqual([...slugs].sort());
    });

    it('link to where each project is today', () => {
      expect(link('grocery')).toBe(
        'https://github.com/AKAspanion/react-native-grocery',
      );
      expect(link('chat')).toBe('https://spanion-video-chat.onrender.com/');
      for (const project of data.projects) {
        expect(project.link).not.toMatch(
          /herokuapp\.com|expo\.io|spanion\.flutterweather\.xyz|ankitkumarspanion/,
        );
      }
    });
  },
);
