import { describe, expect, it } from 'vitest';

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
