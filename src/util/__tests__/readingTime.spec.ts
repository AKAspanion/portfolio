import type { JSONContent } from '@tiptap/vue-3';
import { describe, expect, it } from 'vitest';

import { readingMinutes } from '@/util/readingTime';

const words = (count: number): JSONContent => ({
  type: 'text',
  text: Array.from({ length: count }, () => 'word').join(' '),
});
const node = (type: string, ...content: JSONContent[]): JSONContent => ({
  type,
  content,
});

describe('readingMinutes', () => {
  it('is at least a minute', () => {
    expect(readingMinutes({ type: 'doc' })).toBe(1);
    expect(readingMinutes(node('doc', node('paragraph')))).toBe(1);
  });

  it('rounds up at 200 words a minute', () => {
    const minutes = (count: number) =>
      readingMinutes(node('doc', node('paragraph', words(count))));
    expect(minutes(200)).toBe(1);
    expect(minutes(201)).toBe(2);
    expect(minutes(401)).toBe(3);
  });

  it('counts text inside lists, quotes and code blocks', () => {
    const doc = node(
      'doc',
      node('bulletList', node('listItem', node('paragraph', words(100)))),
      node('blockquote', node('paragraph', words(100))),
      node('codeBlock', words(1)),
    );
    expect(readingMinutes(doc)).toBe(2);
  });

  it('counts a word once when only part of it is bold', () => {
    const half = (text: string) => ({ type: 'text', text });
    const parts = Array.from({ length: 200 }, () => [half('wo'), half('rd ')]);
    expect(
      readingMinutes(node('doc', node('paragraph', ...parts.flat()))),
    ).toBe(1);
  });

  it('keeps words apart across a line break', () => {
    const doc = node(
      'doc',
      node('paragraph', words(100), { type: 'hardBreak' }, words(101)),
    );
    expect(readingMinutes(doc)).toBe(2);
  });
});
