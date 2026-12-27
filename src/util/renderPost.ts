// A post's body as HTML. The stored document is never trusted: it is rebuilt
// from the nodes, marks and attributes below, then written by the schema, which
// escapes every value.
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { generateHTML } from '@tiptap/html';
import type { JSONContent } from '@tiptap/vue-3';

import {
  linkUrl,
  lowlight,
  postExtensions,
  youtubeVideoId,
} from '@/util/postSchema';
import { httpsUrl, SITE_URL } from '@/util/seo';

type Attrs = Record<string, unknown>;
type Mark = NonNullable<JSONContent['marks']>[number];

const none = () => ({});
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const size = (value: unknown) =>
  Number.isInteger(value) && Number(value) > 0 ? value : null;

/** Each node's attributes from the stored ones, or null to drop the node. */
const NODES = new Map<string | undefined, (attrs: Attrs) => Attrs | null>([
  ['paragraph', none],
  ['bulletList', none],
  ['listItem', none],
  ['blockquote', none],
  ['hardBreak', none],
  ['horizontalRule', none],
  ['heading', ({ level }) => ({ level: level === 3 ? 3 : 2 })],
  ['orderedList', ({ start }) => ({ start: size(start) ?? 1 })],
  [
    'codeBlock',
    ({ language }) => ({
      language: /^[\w+#.-]{1,30}$/.test(text(language)) ? language : null,
    }),
  ],
  [
    'figure',
    ({ src, alt, caption, width, height }) => {
      const url = httpsUrl(src);
      if (!url) return null;
      return {
        src: url,
        alt: text(alt),
        caption: text(caption),
        width: size(width),
        height: size(height),
      };
    },
  ],
  [
    'youtube',
    ({ src }) => {
      const id = youtubeVideoId(src);
      // The form the extension turns into the plain embed address.
      return id ? { src: `https://youtu.be/${id}` } : null;
    },
  ],
]);

function linkAttrs({ href }: Attrs): Attrs | null {
  const url = linkUrl(href);
  if (!url) return null;
  const { origin, protocol } = new URL(url);
  // Only another site opens in a new tab.
  return protocol === 'mailto:' || origin === SITE_URL
    ? { href: url, target: null, rel: null }
    : { href: url };
}

const MARKS = new Map<string, (attrs: Attrs) => Attrs | null>([
  ['bold', none],
  ['italic', none],
  ['strike', none],
  ['code', none],
  ['link', linkAttrs],
]);

function sanitizeMarks(marks: JSONContent['marks'] = []): Mark[] {
  return marks.flatMap(({ type, attrs }) => {
    const clean = MARKS.get(type)?.(attrs ?? {});
    return clean ? [{ type, attrs: clean }] : [];
  });
}

function sanitizeNode(node: JSONContent): JSONContent[] {
  if (node.type === 'text') {
    if (!node.text) return [];
    return [
      { type: 'text', text: node.text, marks: sanitizeMarks(node.marks) },
    ];
  }
  const attrs = NODES.get(node.type)?.(node.attrs ?? {});
  if (!attrs) return [];
  return [{ type: node.type, attrs, content: sanitizeAll(node.content) }];
}

const sanitizeAll = (nodes: JSONContent[] = []) => nodes.flatMap(sanitizeNode);

/** The document with only what a post may hold; anything else is dropped. */
export function sanitizeDoc(doc: JSONContent): JSONContent {
  return {
    type: 'doc',
    content: doc?.type === 'doc' ? sanitizeAll(doc.content) : [],
  };
}

type Highlighted = ReturnType<typeof lowlight.highlight>['children'][number];
type Spec = string | [string, { class: string }, ...unknown[]];

/** Highlighted code as nested spans, whose text the schema escapes. */
function toSpec(node: Highlighted): Spec {
  if (node.type === 'text') return node.value;
  if (node.type !== 'element') return '';
  const { className } = node.properties;
  return [
    'span',
    { class: Array.isArray(className) ? className.join(' ') : '' },
    ...node.children.map(toSpec),
  ];
}

// The editor highlights with a plugin, which generateHTML() doesn't run, so
// here the node writes its own spans, choosing the language as the plugin does.
const HighlightedCode = CodeBlockLowlight.extend({
  renderHTML({ node }) {
    const language = node.attrs.language as string | null;
    const code = node.textContent;
    const { children } =
      language && lowlight.registered(language)
        ? lowlight.highlight(language, code)
        : lowlight.highlightAuto(code);
    return [
      'pre',
      [
        'code',
        { class: language ? `language-${language}` : null },
        // highlightAuto() gives nothing back when no language matches.
        ...(children.length > 0 ? children.map(toSpec) : [code]),
      ],
    ];
  },
}).configure({ lowlight });

const extensions = postExtensions.map((extension) =>
  extension.name === HighlightedCode.name ? HighlightedCode : extension,
);

/** The only HTML the blog shows with v-html. */
export function renderPost(doc: JSONContent): string {
  return generateHTML(sanitizeDoc(doc), extensions);
}
