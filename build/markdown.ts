import MarkdownIt from 'markdown-it';
import type { Plugin } from 'vite';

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

export function renderMarkdown(source: string): string {
  return parser.render(source);
}

/** A .md import's default export is its HTML, so no parser reaches the browser. */
export function markdown(): Plugin {
  return {
    name: 'markdown',
    transform(code, id) {
      if (!id.endsWith('.md')) return null;
      return {
        code: `export default ${JSON.stringify(renderMarkdown(code))};`,
        map: null,
      };
    },
  };
}
