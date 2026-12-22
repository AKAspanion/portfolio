// @vitest-environment node
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  fillShell,
  sitemapXml,
  writePages,
  type ServerEntry,
} from '../prerender.ts';

const SHELL = [
  '<html><head><meta name="account" content="kept" />',
  '<!-- seo:start --><title>old</title><!-- seo:end -->',
  '<link rel="stylesheet" crossorigin href="/assets/main.css">',
  '</head><body><div id="app"></div></body></html>',
].join('\n');

const page = {
  html: '<h1>Hi</h1>',
  head: '<title>new</title>',
  stylesheets: [],
};

describe('fillShell', () => {
  it('puts the head between the markers and the page inside #app', () => {
    const out = fillShell(SHELL, page);
    expect(out).toContain('<div id="app"><h1>Hi</h1></div>');
    expect(out).toContain('<title>new</title>');
    expect(out).not.toContain('<title>old</title>');
    expect(out).toContain('<!-- seo:start -->');
    expect(out).toContain('<!-- seo:end -->');
    expect(out).toContain('content="kept"');
  });

  it('links each stylesheet once, inside the head', () => {
    const out = fillShell(SHELL, {
      ...page,
      stylesheets: ['/assets/main.css', '/assets/view.css'],
    });
    expect(out.match(/href="\/assets\/main\.css"/g)).toHaveLength(1);
    expect(out.indexOf('href="/assets/view.css"')).toBeGreaterThan(0);
    expect(out.indexOf('href="/assets/view.css"')).toBeLessThan(
      out.indexOf('</head>'),
    );
  });

  it.each([
    ['<!-- seo:start -->', 'seo:start'],
    ['<!-- seo:end -->', 'seo:end'],
    ['<div id="app"></div>', '<div id="app"></div>'],
  ])('throws for a shell without %s', (part, named) => {
    expect(() => fillShell(SHELL.replace(part, ''), page)).toThrow(named);
  });

  it('keeps replacement patterns in the text as they are', () => {
    const out = fillShell(SHELL, {
      ...page,
      html: '<h1>$& and $1</h1>',
      head: '<title>$` $$</title>',
    });
    expect(out).toContain('<h1>$& and $1</h1>');
    expect(out).toContain('<title>$` $$</title>');
  });
});

describe('sitemapXml', () => {
  it('writes each address, with lastmod only when there is a date', () => {
    const xml = sitemapXml([
      { path: '/', updated: null },
      { path: '/projects/a', updated: '2026-12-23' },
    ]);
    expect(xml).toContain('<loc>https://spanion.in/</loc>');
    expect(xml).toContain(
      '<loc>https://spanion.in/projects/a</loc>\n    <lastmod>2026-12-23</lastmod>',
    );
    expect(xml.match(/<lastmod>/g)).toHaveLength(1);
  });
});

describe('writePages', () => {
  let dir = '';
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'prerender-'));
    await writeFile(join(dir, 'index.html'), SHELL);
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  const head = (robots: string | null) => ({
    title: 'T',
    description: 'D',
    canonical: null,
    robots,
    tags: [],
    jsonLd: [],
  });
  const server = (
    render: ServerEntry['render'] = (path) =>
      Promise.resolve({
        html: `<h1>${path}</h1>`,
        head: head(path === '/404' ? 'noindex' : null),
      }),
  ): ServerEntry => ({
    publicPages: [
      { path: '/', file: 'index.html', updated: null },
      { path: '/projects/a', file: 'projects/a.html', updated: '2026-12-23' },
    ],
    render,
    headHtml: (meta) => `<title>${meta.title}:${meta.robots ?? ''}</title>`,
  });
  const read = (file: string) => readFile(join(dir, file), 'utf8');

  it('writes every page, the 404, the empty shell and the sitemap', async () => {
    await writePages(server(), dir, (path) => [`/assets${path}.css`]);

    expect(await read('index.html')).toContain('<h1>/</h1>');
    const project = await read('projects/a.html');
    expect(project).toContain('<h1>/projects/a</h1>');
    expect(project).toContain('href="/assets/projects/a.css"');
    const notFound = await read('404.html');
    expect(notFound).toContain('<h1>/404</h1>');
    expect(notFound).toContain('<title>T:noindex</title>');
    const app = await read('app.html');
    expect(app).toContain('<div id="app"></div>');
    expect(app).toContain('<meta name="robots" content="noindex" />');
    expect(app).not.toContain('<title>old</title>');
    expect(await read('sitemap.xml')).toContain(
      '<loc>https://spanion.in/projects/a</loc>',
    );
  });

  const failing: [string, ServerEntry['render'], RegExp][] = [
    [
      'whose render throws',
      (path) =>
        path === '/projects/a'
          ? Promise.reject(new Error('boom'))
          : Promise.resolve({ html: '<h1>x</h1>', head: head(null) }),
      /\/projects\/a.*boom/s,
    ],
    [
      'without an h1',
      (path) =>
        Promise.resolve({
          html: path === '/projects/a' ? '<h2>x</h2>' : '<h1>x</h1>',
          head: head(null),
        }),
      /\/projects\/a.*<h1>/s,
    ],
    [
      'that resolves to the not-found page',
      (path) =>
        Promise.resolve({
          html: '<h1>404</h1>',
          head: head(path === '/projects/a' ? 'noindex' : null),
        }),
      /\/projects\/a.*not-found/s,
    ],
  ];
  it.each(failing)(
    'fails for a route %s, naming it',
    async (_, render, why) => {
      await expect(writePages(server(render), dir, () => [])).rejects.toThrow(
        why,
      );
    },
  );
});
