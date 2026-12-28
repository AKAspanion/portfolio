import { generateJSON } from '@tiptap/html';
import type { JSONContent } from '@tiptap/vue-3';
import { describe, expect, it } from 'vitest';

import { postExtensions, youtubeVideoId } from '@/util/postSchema';
import { renderPost, sanitizeDoc } from '@/util/renderPost';

const text = (value: string, ...marks: JSONContent[]): JSONContent => ({
  type: 'text',
  text: value,
  ...(marks.length > 0 && { marks: marks as JSONContent['marks'] }),
});
const node = (
  type: string,
  content: JSONContent[] = [],
  attrs?: Record<string, unknown>,
): JSONContent => ({ type, content, ...(attrs && { attrs }) });
const p = (...content: JSONContent[]) => node('paragraph', content);
const doc = (...content: JSONContent[]) => node('doc', content);
const link = (href: unknown, attrs = {}) => ({
  type: 'link',
  attrs: { href, ...attrs },
});

const render = (...content: JSONContent[]) => {
  const html = renderPost(doc(...content));
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  return { html, body };
};

describe('renderPost', () => {
  it('renders paragraphs, headings and marks', () => {
    const { html } = render(
      p(
        text('b', { type: 'bold' }),
        text('i', { type: 'italic' }),
        text('s', { type: 'strike' }),
        text('c', { type: 'code' }),
        node('hardBreak'),
        text('end'),
      ),
      node('heading', [text('Two')], { level: 2 }),
      node('heading', [text('Three')], { level: 3 }),
      node('horizontalRule'),
    );
    expect(html).toBe(
      '<p><strong>b</strong><em>i</em><s>s</s><code>c</code><br>end</p>' +
        '<h2>Two</h2><h3>Three</h3><hr>',
    );
  });

  it('renders lists and quotes', () => {
    const item = (value: string) => node('listItem', [p(text(value))]);
    const { body } = render(
      node('bulletList', [item('a')]),
      node('orderedList', [item('b')], { start: 3 }),
      node('blockquote', [p(text('q'))]),
    );
    expect(body.querySelector('ul > li > p')?.textContent).toBe('a');
    expect(body.querySelector('ol > li > p')?.textContent).toBe('b');
    expect(body.querySelector('ol')?.getAttribute('start')).toBe('3');
    expect(body.querySelector('blockquote > p')?.textContent).toBe('q');
  });

  it('never renders a first-level heading, which is the title', () => {
    const { body } = render(node('heading', [text('One')], { level: 1 }));
    expect(body.querySelector('h1')).toBeNull();
    expect(body.querySelector('h2')?.textContent).toBe('One');
  });

  it('renders a figure with its size, alt text and caption', () => {
    const { body } = render(
      node('figure', [], {
        src: 'https://images.example/a.webp',
        alt: 'A "beach"',
        caption: 'Goa <b>',
        width: 800,
        height: 600,
      }),
    );
    const img = body.querySelector('figure > img')!;
    expect(img.getAttribute('src')).toBe('https://images.example/a.webp');
    expect(img.getAttribute('alt')).toBe('A "beach"');
    expect(img.getAttribute('width')).toBe('800');
    expect(img.getAttribute('height')).toBe('600');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(body.querySelector('figcaption')?.textContent).toBe('Goa <b>');
    expect(body.querySelector('b')).toBeNull();
  });

  it('leaves the caption out when there is none', () => {
    const { body } = render(
      node('figure', [], { src: 'https://images.example/a.webp', alt: 'A' }),
    );
    expect(body.querySelector('figure > img')).not.toBeNull();
    expect(body.querySelector('figcaption')).toBeNull();
  });

  it.each([
    'http://images.example/a.webp',
    'data:image/svg+xml,<svg onload="alert(1)">',
    'javascript:alert(1)',
    '/a.webp',
    '',
    null,
    ['https://images.example/a.webp'],
  ])('drops a figure whose src is %s', (src) => {
    const { html } = render(p(text('kept')), node('figure', [], { src }));
    expect(html).toBe('<p>kept</p>');
  });

  it('escapes HTML in a text node', () => {
    const { html, body } = render(p(text('<script>alert(1)</script>')));
    expect(html).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
    expect(body.querySelector('script')).toBeNull();
  });
});

describe('code blocks', () => {
  it('highlights the language it names, as escaped spans', () => {
    const source = 'const a = "<b>";';
    const { html, body } = render(
      node('codeBlock', [text(source)], { language: 'javascript' }),
    );
    const code = body.querySelector('pre > code.language-javascript')!;
    expect(code.textContent).toBe(source);
    expect(code.querySelector('span.hljs-keyword')?.textContent).toBe('const');
    expect(code.querySelector('span.hljs-string')?.textContent).toBe('"<b>"');
    expect(html).toContain('&lt;b&gt;');
    expect(body.querySelector('b')).toBeNull();
  });

  it('keeps nested classes and newlines', () => {
    const source = 'function add(a) {\n  return `${a}`;\n}\n';
    const { body } = render(
      node('codeBlock', [text(source)], { language: 'js' }),
    );
    expect(body.querySelector('code')?.textContent).toBe(source);
    expect(body.querySelector('.hljs-title.function_')?.textContent).toBe(
      'add',
    );
    expect(body.querySelector('.hljs-string .hljs-subst')).not.toBeNull();
  });

  it('renders a block with an unknown language, or none', () => {
    const { body } = render(
      node('codeBlock', [text('plain')], { language: 'made-up' }),
      node('codeBlock', [text('plain')]),
      node('codeBlock'),
    );
    const blocks = [...body.querySelectorAll('pre > code')];
    expect(blocks.map((code) => code.textContent)).toEqual([
      'plain',
      'plain',
      '',
    ]);
    expect(blocks[0]?.className).toBe('language-made-up');
    expect(blocks[1]?.hasAttribute('class')).toBe(false);
  });

  it('drops a language that is not a language name', () => {
    const { body } = render(
      node('codeBlock', [text('x')], { language: 'js" onclick="alert(1)' }),
      node('codeBlock', [text('x')], { language: ['js'] }),
    );
    for (const code of body.querySelectorAll('code')) {
      expect(code.getAttributeNames()).toEqual([]);
    }
  });
});

describe('links', () => {
  it('open other sites safely in a new tab', () => {
    const { body } = render(p(text('go', link('https://example.com'))));
    const a = body.querySelector('a')!;
    expect(a.getAttribute('href')).toBe('https://example.com/');
    expect(a.getAttribute('target')).toBe('_blank');
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    expect(a.textContent).toBe('go');
  });

  it('keep mail links and links within the site in the same tab', () => {
    const { body } = render(
      p(
        text('mail', link('mailto:a@example.com')),
        text(' '),
        text('here', link('https://spanion.in/projects/flashcards')),
      ),
    );
    const links = [...body.querySelectorAll('a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      'mailto:a@example.com',
      'https://spanion.in/projects/flashcards',
    ]);
    for (const a of links) expect(a.hasAttribute('target')).toBe(false);
  });

  it.each([
    'javascript:alert(1)',
    ' JaVaScRiPt:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:x',
    'ftp://example.com',
    '//example.com',
    '/privacy',
    '',
    null,
    ['https://example.com'],
  ])('become plain text when the address is %j', (href) => {
    const { html } = render(p(text('go', link(href))));
    expect(html).toBe('<p>go</p>');
  });

  it('take no other attribute from the stored mark', () => {
    const { body } = render(
      p(
        text(
          'go',
          link('https://example.com', {
            target: '_self',
            rel: 'opener',
            class: 'x',
            onclick: 'alert(1)',
          }),
        ),
      ),
    );
    const a = body.querySelector('a')!;
    expect(a.getAttributeNames().sort()).toEqual(['href', 'rel', 'target']);
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
  });
});

describe('YouTube embeds', () => {
  const EMBED = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ';

  it.each([
    'https://youtu.be/dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=abc&t=10',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL123',
    'https://m.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ',
    'https://youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube.com/live/dQw4w9WgXcQ?feature=share',
    'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1',
  ])('%s plays from the no-cookie address', (src) => {
    const { body } = render(node('youtube', [], { src }));
    const iframe = body.querySelector('iframe')!;
    expect(iframe.getAttribute('src')).toBe(EMBED);
    expect(iframe.getAttribute('title')).toBe('YouTube');
  });

  it.each([
    'https://evil.example/embed/x',
    'https://evil.example/embed/dQw4w9WgXcQ',
    'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ',
    'https://evil.example/?u=youtu.be/dQw4w9WgXcQ',
    'https://youtube.com@evil.example/embed/dQw4w9WgXcQ',
    'https://www.youtube.com/playlist?list=PL123',
    'https://www.youtube.com/watch?v="><script>',
    'https://vimeo.com/1',
    'javascript:alert(1)//youtube.com/embed/dQw4w9WgXcQ',
    'nonsense',
    null,
  ])('are dropped for %s', (src) => {
    const { html } = render(p(text('kept')), node('youtube', [], { src }));
    expect(html).toBe('<p>kept</p>');
  });

  it('find the video id', () => {
    expect(youtubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youtubeVideoId('https://vimeo.com/1')).toBeNull();
  });
});

describe('sanitizeDoc', () => {
  it('drops nodes and marks the schema does not have', () => {
    const { html } = render(
      p(text('a', { type: 'underline' }), node('mention', [text('x')])),
      node('iframe', [], { src: 'https://evil.example' }),
      node('constructor'),
      node('__proto__'),
      p(text('b', { type: 'constructor' }), text('')),
    );
    expect(html).toBe('<p>a</p><p>b</p>');
  });

  it('gives an empty document for anything but a document', () => {
    const empty = { type: 'doc', content: [] };
    expect(sanitizeDoc(p(text('x')))).toEqual(empty);
    expect(sanitizeDoc({})).toEqual(empty);
    expect(sanitizeDoc(null as unknown as JSONContent)).toEqual(empty);
    expect(renderPost({ type: 'doc' })).toBe('');
  });

  it('changes neither the given document nor a clean one', () => {
    const dirty = doc(
      p(text('go', link('https://example.com')), text('x', link('data:,'))),
      node('youtube', [], { src: 'https://youtu.be/dQw4w9WgXcQ?t=1' }),
    );
    const before = structuredClone(dirty);
    const clean = sanitizeDoc(dirty);
    expect(dirty).toEqual(before);
    expect(sanitizeDoc(clean)).toEqual(clean);
  });
});

// The editor reads a post back from HTML when part of it is copied and pasted.
describe('a pasted figure', () => {
  const paste = (html: string) =>
    generateJSON(html, postExtensions) as JSONContent;

  it('keeps its image, size, alt text and caption', () => {
    const { html } = render(
      node('figure', [], {
        src: 'https://images.example/a.webp',
        alt: 'A',
        caption: 'Goa',
        width: 800,
        height: 600,
      }),
    );
    expect(renderPost(paste(html))).toBe(html);
  });

  it('is refused when its image is not https', () => {
    const pasted = paste(
      '<figure><img src="http://a.example/a.webp"></figure>',
    );
    expect(JSON.stringify(pasted)).not.toContain('figure');
  });
});
