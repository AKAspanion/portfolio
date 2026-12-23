import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { markdown, renderMarkdown } from '../markdown';

const parse = (source: string) =>
  new DOMParser().parseFromString(renderMarkdown(source), 'text/html');

const link = (href: string) => parse(`[a](${href})`).querySelector('a');

describe('renderMarkdown', () => {
  it('renders Markdown', () => {
    expect(renderMarkdown('## Title')).toContain('<h2>Title</h2>');
  });

  it('shows raw HTML as text', () => {
    const doc = parse('<script>alert(1)</script>');
    expect(doc.querySelector('script')).toBeNull();
    expect(doc.body.textContent).toContain('<script>alert(1)</script>');
  });

  it.each(['https://example.com', 'http://example.com', '//example.com'])(
    'opens %s in a new tab',
    (href) => {
      expect(link(href)?.getAttribute('target')).toBe('_blank');
      expect(link(href)?.getAttribute('rel')).toBe('noopener noreferrer');
    },
  );

  it.each([
    '/privacy',
    '#how',
    'https://spanion.in/privacy',
    'mailto:a@example.com',
  ])('leaves %s in the same tab', (href) => {
    expect(link(href)?.getAttribute('href')).toBe(href);
    expect(link(href)?.hasAttribute('target')).toBe(false);
    expect(link(href)?.hasAttribute('rel')).toBe(false);
  });

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'javascript&colon;alert(1)',
    'vbscript:msgbox(1)',
  ])('makes no link from %s', (href) => {
    const doc = parse(`[a](${href})`);
    expect(doc.body.textContent).toContain('[a]');
    expect(doc.querySelector('[href]')).toBeNull();
  });
});

/** The start of a WebP file of each kind, holding its size. */
const webp = {
  VP8X(width: number, height: number) {
    const data = header('VP8X');
    data.writeUIntLE(width - 1, 24, 3);
    data.writeUIntLE(height - 1, 27, 3);
    return data;
  },
  VP8L(width: number, height: number) {
    const data = header('VP8L');
    data.writeUInt32LE((width - 1) | ((height - 1) << 14), 21);
    return data;
  },
  'VP8 '(width: number, height: number) {
    const data = header('VP8 ');
    data.writeUInt16LE(width, 26);
    data.writeUInt16LE(height, 28);
    return data;
  },
};

function header(kind: string) {
  const data = Buffer.alloc(30);
  data.write('RIFF', 0);
  data.write('WEBP', 8);
  data.write(kind, 12);
  return data;
}

describe('images', () => {
  let publicDir = '';

  beforeAll(() => {
    publicDir = mkdtempSync(join(tmpdir(), 'markdown-'));
    mkdirSync(join(publicDir, 'images'));
    const put = (name: string, data: Buffer) =>
      writeFileSync(join(publicDir, 'images', name), data);
    put('VP8X.webp', webp.VP8X(1600, 900));
    put('VP8L.webp', webp.VP8L(640, 480));
    put('VP8.webp', webp['VP8 '](320, 200));
    put('two words.webp', webp.VP8X(10, 20));
    put('text.webp', Buffer.from('not an image, however long it is'));
  });
  afterAll(() => rmSync(publicDir, { recursive: true }));

  const image = (source: string) =>
    new DOMParser()
      .parseFromString(renderMarkdown(source, publicDir), 'text/html')
      .querySelector('img');

  it.each([
    ['/images/VP8X.webp', '1600', '900'],
    ['/images/VP8L.webp', '640', '480'],
    ['/images/VP8.webp', '320', '200'],
    ['/images/two%20words.webp', '10', '20'],
  ])('gives %s its size, to hold its space', (src, width, height) => {
    const img = image(`![A picture](${src})`);
    expect(img?.getAttribute('src')).toBe(src);
    expect(img?.getAttribute('width')).toBe(width);
    expect(img?.getAttribute('height')).toBe(height);
    expect(img?.getAttribute('style')).toBe(
      `aspect-ratio: ${width} / ${height}`,
    );
  });

  it('keeps the alt text and title, escaped', () => {
    const html = renderMarkdown(
      '![A "boss" <b> & *more*](/images/VP8.webp "Say \\"hi\\"")',
      publicDir,
    );
    expect(html).toContain('alt="A &quot;boss&quot; &lt;b&gt; &amp; more"');
    expect(html).toContain('title="Say &quot;hi&quot;"');
    expect(html).not.toContain('<b>');
  });

  it.each([
    ['/images/missing.webp', 'no such file'],
    ['/images/text.webp', 'not a WebP'],
    ['https://example.com/a.webp', 'under public/'],
    ['//example.com/a.webp', 'under public/'],
    ['a.webp', 'under public/'],
  ])('fails the build for %s', (src, why) => {
    expect(() => renderMarkdown(`![a](${src})`, publicDir)).toThrow(why);
    expect(() => renderMarkdown(`![a](${src})`, publicDir)).toThrow(src);
  });
});

describe('markdown plugin', () => {
  const transform = (code: string, id: string) =>
    (
      markdown().transform as (
        code: string,
        id: string,
      ) => { code: string } | null
    )(code, id);

  it('makes a .md import the HTML', () => {
    expect(transform('# Hi', '/src/a.md')?.code).toBe(
      'export default "<h1>Hi</h1>\\n";',
    );
  });

  it('leaves other files alone', () => {
    expect(transform('# Hi', '/src/a.ts')).toBeNull();
  });
});
