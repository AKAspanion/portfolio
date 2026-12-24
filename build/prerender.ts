// Writes every public page to its own HTML file, so its text is there before
// any JavaScript runs. It builds src/entry-server.ts for Node after the browser
// build, and renders each page with it.
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { build, type Plugin, type ResolvedConfig, type Rollup } from 'vite';

// SITE_URL in src/util/seo.ts, which the build config's TypeScript project
// can't import from.
const SITE_URL = 'https://spanion.in';

const SEO_START = '<!-- seo:start -->';
const SEO_END = '<!-- seo:end -->';
const APP = '<div id="app"></div>';

/** The shell, with one page's head, content and stylesheets in it. */
export function fillShell(
  shell: string,
  page: { html: string; head: string; stylesheets: string[] },
): string {
  for (const marker of [SEO_START, SEO_END, APP, '</head>']) {
    if (!shell.includes(marker)) {
      throw new Error(`The HTML shell has no ${marker}`);
    }
  }
  const links = page.stylesheets
    .filter((href) => !shell.includes(`href="${href}"`))
    .map((href) => `<link rel="stylesheet" crossorigin href="${href}">\n`)
    .join('');

  const start = shell.indexOf(SEO_START) + SEO_START.length;
  const end = shell.indexOf(SEO_END);
  const headed = `${shell.slice(0, start)}\n${page.head}\n${shell.slice(end)}`;
  // Replacer functions, so "$&" and the like in the text stay as written.
  return headed
    .replace('</head>', () => `${links}</head>`)
    .replace(APP, () => `<div id="app">${page.html}</div>`);
}

export function sitemapXml(
  pages: { path: string; updated: string | null }[],
): string {
  const urls = pages.map(({ path, updated }) => {
    const lastmod = updated ? `\n    <lastmod>${updated}</lastmod>` : '';
    return `  <url>\n    <loc>${SITE_URL}${path}</loc>${lastmod}\n  </url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

interface Head {
  title: string;
  robots: string | null;
}

/** What the plugin uses of the built src/entry-server.ts. */
export interface ServerEntry {
  publicPages: { path: string; file: string; updated: string | null }[];
  render(path: string): Promise<{ html: string; head: Head }>;
  headHtml(head: Head): string;
}

// Any address no route has, which renders the not-found page.
const NOT_FOUND_PATH = '/404';

async function renderPage(server: ServerEntry, path: string) {
  try {
    const page = await server.render(path);
    if (!/<h1[\s>]/.test(page.html)) throw new Error('it has no <h1>');
    if (path !== NOT_FOUND_PATH && page.head.robots?.includes('noindex')) {
      throw new Error('it resolves to the not-found page');
    }
    return page;
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    throw new Error(`Couldn't prerender ${path}: ${why}`, { cause: error });
  }
}

/** Writes the pages, the 404, the empty shell and the sitemap into outDir. */
export async function writePages(
  server: ServerEntry,
  outDir: string,
  stylesheetsFor: (path: string) => string[],
): Promise<void> {
  // Read before the home page overwrites it.
  const shell = await readFile(join(outDir, 'index.html'), 'utf8');

  async function write(file: string, content: string) {
    const target = join(outDir, file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  const pages = [
    ...server.publicPages,
    { path: NOT_FOUND_PATH, file: '404.html' },
  ];
  // One at a time: the pages share the translations.
  for (const { path, file } of pages) {
    const { html, head } = await renderPage(server, path);
    await write(
      file,
      fillShell(shell, {
        html,
        head: server.headHtml(head),
        stylesheets: stylesheetsFor(path),
      }),
    );
  }
  // The shell with no content, for pages that are filled in elsewhere.
  await write(
    'app.html',
    fillShell(shell, {
      html: '',
      head: '<meta name="robots" content="noindex" />',
      stylesheets: [],
    }),
  );
  await write('sitemap.xml', sitemapXml(server.publicPages));
}

/** The lazy-loaded view of a page; the home view is part of the main chunk. */
function viewOf(path: string): string | null {
  if (path === '/') return null;
  if (path === '/privacy') return 'src/views/PrivacyPolicy.vue';
  if (path.startsWith('/projects/')) return 'src/views/ProjectView.vue';
  return 'src/views/NotFound.vue';
}

/** The stylesheets of a page's view, and of the chunks it imports. */
function stylesheetFinder(
  config: ResolvedConfig,
  chunks: Rollup.OutputChunk[],
) {
  return (path: string): string[] => {
    const view = viewOf(path);
    if (!view) return [];
    const id = resolve(config.root, view);
    const chunk = chunks.find((c) => c.moduleIds.includes(id));
    if (!chunk) throw new Error(`No chunk holds ${view}, the view of ${path}`);

    const files = new Set<string>();
    const css = new Set<string>();
    const visit = (current: Rollup.OutputChunk) => {
      if (files.has(current.fileName)) return;
      files.add(current.fileName);
      for (const name of current.imports) {
        const imported = chunks.find((c) => c.fileName === name);
        if (imported) visit(imported);
      }
      for (const file of current.viteMetadata?.importedCss ?? []) {
        css.add(`${config.base}${file}`);
      }
    };
    visit(chunk);
    return [...css];
  };
}

export function prerender(): Plugin {
  let config: ResolvedConfig;
  let chunks: Rollup.OutputChunk[] | undefined;

  return {
    name: 'prerender',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    writeBundle(_options, bundle) {
      chunks = Object.values(bundle).filter((file) => file.type === 'chunk');
    },
    async closeBundle() {
      // Not for the Node build below, nor after a build that wrote nothing.
      if (config.build.ssr || !chunks) return;
      const browserChunks = chunks;
      chunks = undefined;

      // Inside the project, so the built file finds node_modules.
      const parent = resolve(config.root, 'node_modules/.tmp');
      await mkdir(parent, { recursive: true });
      const serverDir = await mkdtemp(join(parent, 'prerender-'));
      try {
        await build({
          root: config.root,
          configFile: config.configFile,
          mode: config.mode,
          logLevel: 'warn',
          // Node can't import the stylesheets Vuetify's modules import.
          ssr: { noExternal: ['vuetify'] },
          build: {
            ssr: 'src/entry-server.ts',
            outDir: serverDir,
            copyPublicDir: false,
          },
        });
        const entry = pathToFileURL(join(serverDir, 'entry-server.js')).href;
        await writePages(
          (await import(entry)) as ServerEntry,
          resolve(config.root, config.build.outDir),
          stylesheetFinder(config, browserChunks),
        );
      } finally {
        await rm(serverDir, { recursive: true, force: true });
      }
    },
  };
}
