import { EditorContent, type Editor, type JSONContent } from '@tiptap/vue-3';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import en from '@/assets/i18n/en/lang.json';
import { mountWithApp } from '@/test/mount';

import PostEditor from '../PostEditor.vue';

const uploadImage = vi.hoisted(() => vi.fn());
vi.mock('@/util/postsManager', () => ({ uploadImage }));
const resizeImage = vi.hoisted(() => vi.fn());
vi.mock('@/util/resizeImage', () => ({ resizeImage }));

const paragraph = (text: string, marks?: JSONContent['marks']) => ({
  type: 'paragraph',
  content: [{ type: 'text', text, ...(marks && { marks }) }],
});
const doc = (...content: JSONContent[]): JSONContent => ({
  type: 'doc',
  content,
});

const blob = new Blob(['image'], { type: 'image/webp' });
const file = new File(['photo'], 'goa.png', { type: 'image/png' });
const IMAGE = 'https://img.example/goa.webp';

async function open(modelValue = doc(paragraph('Hello world'))) {
  const { wrapper } = await mountWithApp(PostEditor, {
    props: { modelValue, postId: 'p1' },
  });
  await flushPromises();
  const editor = wrapper.findComponent(EditorContent).props('editor') as Editor;

  const tool = (name: keyof typeof en.toolbar) =>
    wrapper.get(`button[aria-label="${en.toolbar[name]}"]`);
  const pressed = (name: keyof typeof en.toolbar) =>
    tool(name).attributes('aria-pressed');
  /** The document last given to the parent. */
  const emitted = () =>
    wrapper.emitted<[JSONContent]>('update:modelValue')?.at(-1)?.[0];
  const nodes = (type: string) =>
    (emitted()?.content ?? []).filter((node) => node.type === type);
  const label = (text: string) => {
    const id = wrapper
      .findAll('label')
      .find((el) => el.text() === text)
      ?.attributes('for');
    return wrapper.get(`[id="${id}"]`);
  };
  const asks = (text: string) =>
    wrapper.findAll('label').some((el) => el.text() === text);
  const pick = async (picked = file) => {
    const input = wrapper.get<HTMLInputElement>('input[type="file"]');
    Object.defineProperty(input.element, 'files', {
      value: [picked],
      configurable: true,
    });
    await input.trigger('change');
  };
  const submit = () => wrapper.get('form').trigger('submit');
  return {
    wrapper,
    editor,
    tool,
    pressed,
    emitted,
    nodes,
    label,
    asks,
    pick,
    submit,
  };
}

const consoleError = vi.spyOn(console, 'error');

beforeEach(() => {
  consoleError.mockImplementation(() => {});
  resizeImage.mockResolvedValue({ blob, width: 1200, height: 800 });
  uploadImage.mockResolvedValue({ url: IMAGE, path: 'blog/p1/goa.webp' });
  // jsdom lays nothing out, which ProseMirror asks about when it scrolls.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

afterEach(() => {
  vi.resetAllMocks();
  document.body.innerHTML = '';
});

describe('the toolbar', () => {
  const names = [
    'paragraph',
    'h2',
    'h3',
    'bold',
    'italic',
    'strike',
    'code',
    'link',
    'bullet-list',
    'ordered-list',
    'quote',
    'code-block',
    'image',
    'rule',
    'youtube',
    'undo',
    'redo',
  ] as const;

  it('has every button, named and with its state', async () => {
    const { wrapper, tool, pressed } = await open();
    const toolbar = wrapper.get('[role="toolbar"]');
    expect(toolbar.attributes('aria-label')).toBe('Formatting');
    expect(
      toolbar.findAll('button').map((button) => button.attributes('type')),
    ).toEqual(names.map(() => 'button'));
    for (const name of names) {
      expect(tool(name).isVisible()).toBe(true);
      expect(pressed(name)).toBe(name === 'paragraph' ? 'true' : 'false');
    }
    wrapper.unmount();
  });

  it.each([
    ['bold', 'bold'],
    ['italic', 'italic'],
    ['strike', 'strike'],
    ['code', 'code'],
  ] as const)('turns %s on and off', async (name, mark) => {
    const { wrapper, editor, tool, pressed, emitted } = await open();
    editor.commands.selectAll();
    await tool(name).trigger('click');
    expect(emitted()).toEqual(doc(paragraph('Hello world', [{ type: mark }])));
    await vi.waitFor(() => expect(pressed(name)).toBe('true'));
    await tool(name).trigger('click');
    expect(emitted()).toEqual(doc(paragraph('Hello world')));
    await vi.waitFor(() => expect(pressed(name)).toBe('false'));
    wrapper.unmount();
  });

  it.each([
    ['h2', 'heading', { level: 2 }],
    ['h3', 'heading', { level: 3 }],
    ['bullet-list', 'bulletList', undefined],
    ['ordered-list', 'orderedList', undefined],
    ['quote', 'blockquote', undefined],
    ['code-block', 'codeBlock', undefined],
  ] as const)('makes the block a %s', async (name, type, attrs) => {
    const { wrapper, tool, pressed, emitted } = await open();
    await tool(name).trigger('click');
    expect(emitted()?.content?.[0]).toMatchObject({
      type,
      ...(attrs && { attrs }),
    });
    await vi.waitFor(() => expect(pressed(name)).toBe('true'));
    wrapper.unmount();
  });

  it('makes a heading a paragraph again', async () => {
    const { wrapper, tool, pressed, emitted } = await open(
      doc({ ...paragraph('Hello'), type: 'heading', attrs: { level: 2 } }),
    );
    expect(pressed('h2')).toBe('true');
    await tool('paragraph').trigger('click');
    expect(emitted()?.content?.[0]).toEqual(paragraph('Hello'));
    wrapper.unmount();
  });

  it('adds a rule, undoes it and redoes it', async () => {
    const { wrapper, tool, nodes } = await open();
    await tool('rule').trigger('click');
    expect(nodes('horizontalRule')).toHaveLength(1);
    await tool('undo').trigger('click');
    expect(nodes('horizontalRule')).toHaveLength(0);
    await tool('redo').trigger('click');
    expect(nodes('horizontalRule')).toHaveLength(1);
    wrapper.unmount();
  });

  it('is one tab stop, with the arrows moving inside it', async () => {
    const { wrapper, tool } = await open();
    const toolbar = wrapper.get('[role="toolbar"]');
    const stops = () =>
      toolbar
        .findAll('button')
        .filter((button) => button.attributes('tabindex') === '0')
        .map((button) => button.attributes('aria-label'));
    const focused = () => document.activeElement?.getAttribute('aria-label');
    expect(stops()).toEqual(['Paragraph']);

    (tool('paragraph').element as HTMLElement).focus();
    await toolbar.trigger('keydown', { key: 'ArrowRight' });
    expect(focused()).toBe('Heading 2');
    expect(stops()).toEqual(['Heading 2']);
    await toolbar.trigger('keydown', { key: 'End' });
    expect(focused()).toBe('Redo');
    await toolbar.trigger('keydown', { key: 'ArrowRight' });
    expect(focused()).toBe('Paragraph');
    await toolbar.trigger('keydown', { key: 'ArrowLeft' });
    expect(focused()).toBe('Redo');
    await toolbar.trigger('keydown', { key: 'Home' });
    expect(focused()).toBe('Paragraph');
    wrapper.unmount();
  });

  it('picks the language of a code block', async () => {
    const { wrapper, tool, emitted, asks, label } = await open();
    expect(asks('Code language')).toBe(false);
    await tool('code-block').trigger('click');
    await vi.waitFor(() => expect(asks('Code language')).toBe(true));
    await label('Code language').setValue('typescript');
    expect(emitted()?.content?.[0]?.attrs).toEqual({ language: 'typescript' });
    await label('Code language').setValue('');
    expect(emitted()?.content?.[0]?.attrs).toEqual({ language: null });
    wrapper.unmount();
  });
});

describe('the text', () => {
  it('is a labelled text box with the document it was given', async () => {
    const { wrapper } = await open();
    const box = wrapper.get('[contenteditable="true"]');
    expect(box.text()).toBe('Hello world');
    expect(box.attributes()).toMatchObject({
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-label': 'Body',
    });
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    wrapper.unmount();
  });

  it('follows another document from the parent, and not its own', async () => {
    const { wrapper, editor, emitted } = await open();
    editor.commands.insertContentAt(1, 'Oh. ');
    const own = emitted()!;
    const setContent = vi.spyOn(editor.commands, 'setContent');
    await wrapper.setProps({ modelValue: own });
    expect(setContent).not.toHaveBeenCalled();
    expect(editor.getText()).toBe('Oh. Hello world');

    await wrapper.setProps({ modelValue: doc(paragraph('Another')) });
    expect(editor.getText()).toBe('Another');
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
    wrapper.unmount();
  });
});

describe('a link', () => {
  const link = (href: string) => [
    {
      type: 'link',
      attrs: expect.objectContaining({ href }) as Record<string, unknown>,
    },
  ];

  it.each(['javascript:alert(1)', 'data:text/html,x', 'example.com', ''])(
    'refuses %j and says why',
    async (address) => {
      const { wrapper, editor, tool, label, submit } = await open();
      editor.commands.selectAll();
      await tool('link').trigger('click');
      await label('Link URL').setValue(address);
      await submit();
      expect(wrapper.get('[role="alert"]').text()).toBe(
        'Links must start with https://, http:// or mailto:',
      );
      expect(label('Link URL').attributes('aria-invalid')).toBe('true');
      expect(wrapper.emitted('update:modelValue')).toBeUndefined();
      wrapper.unmount();
    },
  );

  it('goes on the selected text, in its normal form', async () => {
    const { wrapper, editor, tool, pressed, label, asks, emitted, submit } =
      await open();
    editor.commands.selectAll();
    await tool('link').trigger('click');
    expect(document.activeElement).toBe(label('Link URL').element);
    await label('Link URL').setValue('  HTTPS://Example.com ');
    await submit();
    expect(emitted()).toEqual(
      doc(paragraph('Hello world', link('https://example.com/'))),
    );
    expect(asks('Link URL')).toBe(false);
    await vi.waitFor(() => expect(pressed('link')).toBe('true'));
    wrapper.unmount();
  });

  it('is its own text when none is selected', async () => {
    const { wrapper, editor, tool, label, emitted, submit } = await open();
    editor.commands.setTextSelection(1);
    await tool('link').trigger('click');
    await label('Link URL').setValue('mailto:me@example.com');
    await submit();
    expect(emitted()?.content?.[0]?.content?.[0]).toEqual({
      type: 'text',
      text: 'mailto:me@example.com',
      marks: link('mailto:me@example.com'),
    });
    wrapper.unmount();
  });

  it('starts from the link under the cursor, and goes when emptied', async () => {
    const { wrapper, editor, tool, label, emitted, submit } = await open(
      doc(
        paragraph('Hello', [
          { type: 'link', attrs: { href: 'https://example.com/a' } },
        ]),
      ),
    );
    editor.commands.setTextSelection(3);
    await tool('link').trigger('click');
    const input = label('Link URL');
    expect((input.element as HTMLInputElement).value).toBe(
      'https://example.com/a',
    );
    await input.setValue('');
    await submit();
    expect(emitted()).toEqual(doc(paragraph('Hello')));
    wrapper.unmount();
  });

  it('is given up with Escape or Cancel', async () => {
    const { wrapper, tool, label, asks } = await open();
    await tool('link').trigger('click');
    await label('Link URL').trigger('keydown', { key: 'Escape' });
    expect(asks('Link URL')).toBe(false);
    await tool('link').trigger('click');
    await wrapper
      .findAll('form button')
      .find((button) => button.text() === 'Cancel')
      ?.trigger('click');
    expect(asks('Link URL')).toBe(false);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    wrapper.unmount();
  });
});

describe('a YouTube video', () => {
  it.each([
    'https://vimeo.com/1',
    'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=short',
  ])('refuses %s', async (address) => {
    const { wrapper, tool, label, submit } = await open();
    await tool('youtube').trigger('click');
    await label('YouTube link').setValue(address);
    await submit();
    expect(wrapper.get('[role="alert"]').text()).toBe(
      "That isn't a YouTube link",
    );
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    wrapper.unmount();
  });

  it('is added by its id alone', async () => {
    const { wrapper, tool, label, nodes, submit } = await open();
    await tool('youtube').trigger('click');
    await label('YouTube link').setValue(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=x',
    );
    await submit();
    expect(nodes('youtube')).toHaveLength(1);
    expect(nodes('youtube')[0]?.attrs?.src).toBe(
      'https://youtu.be/dQw4w9WgXcQ',
    );
    wrapper.unmount();
  });
});

describe('an image', () => {
  it('is resized, uploaded, described and added with its size', async () => {
    const { wrapper, editor, pick, label, nodes, submit } = await open();
    editor.commands.selectAll();
    await pick();
    await flushPromises();
    expect(resizeImage).toHaveBeenCalledExactlyOnceWith(file);
    expect(uploadImage).toHaveBeenCalledExactlyOnceWith('p1', blob);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();

    // The description is for readers who can't see the image.
    await submit();
    expect(wrapper.get('[role="alert"]').text()).toBe('Required');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();

    await label('Describe the image').setValue(' A beach ');
    await label('Caption (optional)').setValue('Goa');
    await submit();
    expect(nodes('figure')).toEqual([
      {
        type: 'figure',
        attrs: {
          src: IMAGE,
          alt: 'A beach',
          caption: 'Goa',
          width: 1200,
          height: 800,
        },
      },
    ]);
    // It is added after the selected text, not in its place.
    expect(nodes('paragraph')[0]).toEqual(paragraph('Hello world'));
    wrapper.unmount();
  });

  it('is not replaced by what is typed next', async () => {
    const { wrapper, editor, pick, label, nodes, submit } = await open();
    editor.commands.setTextSelection(12);
    await pick();
    await flushPromises();
    await label('Describe the image').setValue('A beach');
    await submit();
    editor.view.dispatch(editor.state.tr.insertText('Next'));
    expect(nodes('figure')).toHaveLength(1);
    expect(nodes('paragraph').at(-1)).toEqual(paragraph('Next'));
    wrapper.unmount();
  });

  it.each([
    ['resizing', resizeImage, new Error('image-too-large'), 'image-too-large'],
    [
      'uploading',
      uploadImage,
      Object.assign(new Error('Hello world'), { code: 'storage/unknown' }),
      'storage/unknown',
    ],
    [
      'reading',
      resizeImage,
      new DOMException('secret', 'InvalidStateError'),
      'InvalidStateError',
    ],
  ])(
    'adds nothing when %s fails, and logs the code once',
    async (_, step, error, code) => {
      step.mockRejectedValue(error);
      const { wrapper, pick, asks } = await open();
      await pick();
      await flushPromises();
      expect(wrapper.emitted('upload-error')).toEqual([[]]);
      expect(wrapper.emitted('update:modelValue')).toBeUndefined();
      expect(asks('Describe the image')).toBe(false);
      expect(consoleError.mock.calls).toEqual([
        ['Could not upload an image', code],
      ]);
      wrapper.unmount();
    },
  );

  it('is uploaded one at a time', async () => {
    resizeImage.mockReturnValue(new Promise(() => {}));
    const { wrapper, tool, pick } = await open();
    const click = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => {});
    await tool('image').trigger('click');
    expect(click).toHaveBeenCalledOnce();
    await pick();
    await pick();
    await tool('image').trigger('click');
    expect(resizeImage).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(wrapper.find('[role="progressbar"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('that was uploaded is not lost to another button', async () => {
    const { wrapper, tool, pick, asks } = await open();
    await pick();
    await flushPromises();
    await tool('link').trigger('click');
    expect(asks('Describe the image')).toBe(true);
    expect(asks('Link URL')).toBe(false);
    wrapper.unmount();
  });
});
