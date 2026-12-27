import type { JSONContent } from '@tiptap/vue-3';

export const WORDS_PER_MINUTE = 200;

/** The text of a node, with a space wherever a block or a line ends. */
function textOf(node: JSONContent): string {
  if (node.type === 'text') return node.text ?? '';
  return `${(node.content ?? []).map(textOf).join('')} `;
}

/** How long a post takes to read, rounded up to at least a minute. */
export function readingMinutes(doc: JSONContent): number {
  const words = textOf(doc).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
