import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import MarkdownIt from 'markdown-it';
import type { Plugin } from 'vite';

import { webpSize } from './webp.ts';

// The host of SITE_URL in src/util/seo.ts, which the build config's
// TypeScript project can't import from.
const SITE_HOST = 'spanion.in';

// Raw HTML stays off: an article is shown with v-html. markdown-it's own link
// check already refuses javascript:, vbscript:, file: and data: addresses.
const parser = new MarkdownIt({ html: false });

function isOtherSite(href: string): boolean {
  return (
    /^(https?:)?\/\//i.test(href) &&
    new URL(href, `https://${SITE_HOST}`).hostname !== SITE_HOST
  );
}

parser.renderer.rules.link_open = (tokens, index, options, _env, self) => {
  const token = tokens[index];
  if (token && isOtherSite(String(token.attrGet('href') ?? ''))) {
    token.attrSet('target', '_blank');
    token.attrSet('rel', 'noopener noreferrer');
  }
  return self.renderToken(tokens, index, options);
};

/** The size of an image the site serves from public/. */
function sizeOf(src: string, publicDir: string) {
  if (!src.startsWith('/') || src.startsWith('//')) {
    throw new Error(`The image ${src} isn't a path under public/`);
  }
  const file = join(publicDir, decodeURI(src));
  if (!existsSync(file)) {
    throw new Error(`The image ${src} has no such file under public/`);
  }
  const size = webpSize(readFileSync(file));
  if (!size) throw new Error(`The image ${src} is not a WebP file`);
  return size;
}

// The size goes into the HTML, so the image's space is held before it arrives.
// The aspect ratio is set too: without it, a failed image gives up its height.
const renderImage = parser.renderer.rules.image;
parser.renderer.rules.image = (tokens, index, options, env, self) => {
  const token = tokens[index];
  if (!token || !renderImage) throw new Error('markdown-it has no image rule');
  const { width, height } = sizeOf(
    String(token.attrGet('src')),
    String(env?.['publicDir']),
  );
  token.attrSet('width', String(width));
  token.attrSet('height', String(height));
  token.attrSet('style', `aspect-ratio: ${width} / ${height}`);
  return renderImage(tokens, index, options, env, self);
};

export function renderMarkdown(
  source: string,
  publicDir = resolve('public'),
): string {
  return parser.render(source, { publicDir });
}

/** A .md import's default export is its HTML, so no parser reaches the browser. */
export function markdown(): Plugin {
  let publicDir: string | undefined;

  return {
    name: 'markdown',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    transform(code, id) {
      if (!id.endsWith('.md')) return null;
      const html = renderMarkdown(code, publicDir);
      return { code: `export default ${JSON.stringify(html)};`, map: null };
    },
  };
}
