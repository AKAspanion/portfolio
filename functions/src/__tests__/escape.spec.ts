// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { escapeHtml, jsonForScript } from '../escape';

describe('escapeHtml', () => {
  it('escapes every character that can leave a text or an attribute', () => {
    expect(escapeHtml(`<a href="x" title='y'>R&D</a>`)).toBe(
      '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;R&amp;D&lt;/a&gt;',
    );
  });

  it('leaves other text alone, and escapes what looks escaped', () => {
    expect(escapeHtml('नमस्ते — $& ok')).toBe('नमस्ते — $&amp; ok');
    expect(escapeHtml('&lt;')).toBe('&amp;lt;');
  });
});

describe('jsonForScript', () => {
  it('holds nothing that can close a script, and parses back', () => {
    const value = { text: '</script><!-- & \u2028 \u2029', list: [1, null] };
    const json = jsonForScript(value);
    expect(json).not.toMatch(/[<>&\u2028\u2029]/);
    expect(JSON.parse(json)).toEqual(value);
  });
});
