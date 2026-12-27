<script setup lang="ts">
import { NodeSelection, Selection } from '@tiptap/pm/state';
import {
  EditorContent,
  useEditor,
  type ChainedCommands,
  type Editor,
  type JSONContent,
} from '@tiptap/vue-3';
import { computed, nextTick, ref, toRaw, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTheme } from 'vuetify';

import { toolbarIcons } from '@/icons';
import { errorCode } from '@/util/errorCode';
import { uploadImage } from '@/util/postsManager';
import {
  linkUrl,
  lowlight,
  postExtensions,
  youtubeVideoId,
} from '@/util/postSchema';
import { resizeImage } from '@/util/resizeImage';

const props = defineProps<{ modelValue: JSONContent; postId: string }>();
const emit = defineEmits<{
  'update:modelValue': [JSONContent];
  'upload-error': [];
}>();

const { t } = useI18n();
const theme = useTheme();

/** The document last given to the parent, which gives it back as a prop. */
let ownDocument = toRaw(props.modelValue);

const editor = useEditor({
  content: ownDocument,
  extensions: postExtensions,
  editorProps: {
    attributes: () => ({
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-label': t('editor.body'),
    }),
  },
  onUpdate: ({ editor: changed }) => {
    ownDocument = changed.getJSON();
    emit('update:modelValue', ownDocument);
  },
});

watch(
  () => toRaw(props.modelValue),
  (next) => {
    if (next === ownDocument) return;
    ownDocument = next;
    editor.value?.commands.setContent(next, { emitUpdate: false });
  },
);

/* The toolbar */

type ToolName = keyof typeof toolbarIcons;

interface Tool {
  name: ToolName;
  active: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

/** A button that runs a command on the text, which takes the focus back. */
const command = (
  name: ToolName,
  active: Tool['active'],
  change: (chain: ChainedCommands) => ChainedCommands,
): Tool => ({
  name,
  active,
  run: (editor) => change(editor.chain().focus()).run(),
});

const never = () => false;

const tools: Tool[] = [
  command(
    'paragraph',
    (e) => e.isActive('paragraph'),
    (c) => c.setParagraph(),
  ),
  command(
    'h2',
    (e) => e.isActive('heading', { level: 2 }),
    (c) => c.toggleHeading({ level: 2 }),
  ),
  command(
    'h3',
    (e) => e.isActive('heading', { level: 3 }),
    (c) => c.toggleHeading({ level: 3 }),
  ),
  command(
    'bold',
    (e) => e.isActive('bold'),
    (c) => c.toggleBold(),
  ),
  command(
    'italic',
    (e) => e.isActive('italic'),
    (c) => c.toggleItalic(),
  ),
  command(
    'strike',
    (e) => e.isActive('strike'),
    (c) => c.toggleStrike(),
  ),
  command(
    'code',
    (e) => e.isActive('code'),
    (c) => c.toggleCode(),
  ),
  {
    name: 'link',
    active: (e) => e.isActive('link'),
    run: (e) =>
      ask({
        kind: 'link',
        text: String(e.getAttributes('link').href ?? ''),
      }),
  },
  command(
    'bullet-list',
    (e) => e.isActive('bulletList'),
    (c) => c.toggleBulletList(),
  ),
  command(
    'ordered-list',
    (e) => e.isActive('orderedList'),
    (c) => c.toggleOrderedList(),
  ),
  command(
    'quote',
    (e) => e.isActive('blockquote'),
    (c) => c.toggleBlockquote(),
  ),
  command(
    'code-block',
    (e) => e.isActive('codeBlock'),
    (c) => c.toggleCodeBlock(),
  ),
  {
    name: 'image',
    active: (e) => e.isActive('figure'),
    run: () => {
      if (uploading.value) return;
      if (prompt.value?.kind === 'image') focusPrompt();
      else fileInput.value?.click();
    },
  },
  command(
    'rule',
    (e) => e.isActive('horizontalRule'),
    (c) => c.setHorizontalRule(),
  ),
  {
    name: 'youtube',
    active: (e) => e.isActive('youtube'),
    run: () => ask({ kind: 'youtube', text: '' }),
  },
  command('undo', never, (c) => c.undo()),
  command('redo', never, (c) => c.redo()),
];

const toolbar = ref<HTMLElement>();
/** The one button the Tab key stops at; the arrow keys move it. */
const tabStop = ref(0);

function onToolbarKeydown(e: KeyboardEvent) {
  const count = tools.length;
  const next = new Map([
    ['ArrowRight', (tabStop.value + 1) % count],
    ['ArrowLeft', (tabStop.value - 1 + count) % count],
    ['Home', 0],
    ['End', count - 1],
  ]).get(e.key);
  if (next === undefined) return;
  e.preventDefault();
  tabStop.value = next;
  toolbar.value?.querySelectorAll('button')[next]?.focus();
}

const languages = lowlight.listLanguages().sort();

const inCodeBlock = computed(() => !!editor.value?.isActive('codeBlock'));
const language = computed({
  get: () => String(editor.value?.getAttributes('codeBlock').language ?? ''),
  set: (value) =>
    editor.value?.commands.updateAttributes('codeBlock', {
      language: value || null,
    }),
});
/** A language pasted in with its code may be one lowlight doesn't know. */
const languageOptions = computed(() =>
  !language.value || languages.includes(language.value)
    ? languages
    : [language.value, ...languages],
);

/* What a link, an image or a video needs before it can be added */

interface UploadedImage {
  src: string;
  width: number;
  height: number;
}
/** `text` is the address, or the image's description. */
type Prompt =
  | { kind: 'link' | 'youtube'; text: string }
  | { kind: 'image'; text: string; caption: string; image: UploadedImage };

const LABELS = {
  link: 'editor.link-prompt',
  youtube: 'editor.youtube-prompt',
  image: 'editor.alt-prompt',
} as const;
const REFUSALS = {
  link: 'editor.bad-link',
  youtube: 'editor.bad-youtube',
  image: 'editor.required',
} as const;

const prompt = ref<Prompt | null>(null);
const refused = ref(false);
const promptInput = ref<HTMLInputElement>();

function focusPrompt() {
  void nextTick(() => promptInput.value?.focus());
}

function ask(next: Prompt) {
  // An uploaded image that still waits for its description isn't dropped.
  if (prompt.value?.kind !== 'image') {
    prompt.value = next;
    refused.value = false;
  }
  focusPrompt();
}

function closePrompt() {
  prompt.value = null;
  editor.value?.commands.focus();
}

/** Adds a block after the selection, and leaves the cursor after the block. */
function insertBlock(target: Editor, block: JSONContent) {
  target
    .chain()
    .focus()
    .insertContentAt(target.state.selection.to, block)
    .command(({ tr }) => {
      // While the new block is selected, typing would replace it.
      if (!(tr.selection instanceof NodeSelection)) return true;
      const { to } = tr.selection;
      if (!tr.doc.resolve(to).nodeAfter) {
        tr.insert(to, target.schema.nodes.paragraph!.create());
      }
      tr.setSelection(Selection.near(tr.doc.resolve(to)));
      return true;
    })
    .run();
}

/** Links the selection, or removes its link. False when the address is bad. */
function applyLink(target: Editor, address: string): boolean {
  const chain = target.chain().focus();
  if (!address && target.isActive('link')) return chain.unsetLink().run();
  const href = linkUrl(address);
  if (!href) return false;
  if (target.state.selection.empty && !target.isActive('link')) {
    return (
      chain
        .insertContent({
          type: 'text',
          text: address,
          marks: [{ type: 'link', attrs: { href } }],
        })
        // What is typed next isn't part of the link.
        .unsetMark('link')
        .run()
    );
  }
  return chain.extendMarkRange('link').setLink({ href }).run();
}

function submitPrompt() {
  const target = editor.value;
  const asked = prompt.value;
  if (!target || !asked) return;
  const text = asked.text.trim();
  let valid: boolean;

  if (asked.kind === 'link') {
    valid = applyLink(target, text);
  } else if (asked.kind === 'youtube') {
    const id = youtubeVideoId(text);
    valid = id !== null;
    if (id) {
      insertBlock(target, {
        type: 'youtube',
        attrs: { src: `https://youtu.be/${id}` },
      });
    }
  } else {
    valid = text !== '';
    if (valid) {
      insertBlock(target, {
        type: 'figure',
        attrs: { ...asked.image, alt: text, caption: asked.caption.trim() },
      });
    }
  }

  refused.value = !valid;
  if (valid) prompt.value = null;
  else focusPrompt();
}

/* Images */

const fileInput = ref<HTMLInputElement>();
const uploading = ref(false);

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  // So that picking the same file again is a change too.
  input.value = '';
  if (!file || uploading.value) return;
  uploading.value = true;
  try {
    const { blob, width, height } = await resizeImage(file);
    const { url } = await uploadImage(props.postId, blob);
    prompt.value = {
      kind: 'image',
      text: '',
      caption: '',
      image: { src: url, width, height },
    };
    refused.value = false;
    focusPrompt();
  } catch (error) {
    console.error('Could not upload an image', errorCode(error));
    emit('upload-error');
  } finally {
    uploading.value = false;
  }
}
</script>

<template>
  <div
    class="post-editor"
    :style="{ '--error': theme.current.value.dark ? '#ffa8bd' : '#b00020' }"
  >
    <div
      class="post-editor__bar"
      :style="{ background: theme.current.value.dark ? '#212121' : '#e0e0e0' }"
    >
      <div
        ref="toolbar"
        role="toolbar"
        class="post-editor__tools"
        :aria-label="t('toolbar.label')"
        @keydown="onToolbarKeydown"
      >
        <!-- A mouse press leaves the focus, and the selection, in the text. -->
        <button
          v-for="(tool, i) in tools"
          :key="tool.name"
          type="button"
          class="post-editor__tool"
          :tabindex="i === tabStop ? 0 : -1"
          :aria-label="t(`toolbar.${tool.name}`)"
          :title="t(`toolbar.${tool.name}`)"
          :aria-pressed="!!editor && tool.active(editor)"
          @mousedown.prevent
          @focus="tabStop = i"
          @click="editor && tool.run(editor)"
        >
          <v-icon size="20" :icon="toolbarIcons[tool.name]" />
        </button>
      </div>

      <v-progress-circular
        v-if="uploading"
        indeterminate
        size="24"
        width="2"
        class="ma-2"
        :aria-label="t('a11y.loading')"
      />

      <div v-if="inCodeBlock" class="post-editor__row">
        <label for="post-code-language">{{ t('toolbar.code-language') }}</label>
        <select
          id="post-code-language"
          v-model="language"
          class="post-editor__input"
        >
          <option value="">{{ t('toolbar.code-auto') }}</option>
          <option v-for="name in languageOptions" :key="name" :value="name">
            {{ name }}
          </option>
        </select>
      </div>

      <form
        v-if="prompt"
        class="post-editor__row"
        novalidate
        @submit.prevent="submitPrompt"
        @keydown.esc="closePrompt"
      >
        <label for="post-prompt">{{ t(LABELS[prompt.kind]) }}</label>
        <input
          id="post-prompt"
          ref="promptInput"
          v-model="prompt.text"
          type="text"
          class="post-editor__input"
          :inputmode="prompt.kind === 'image' ? 'text' : 'url'"
          autocomplete="off"
          :aria-invalid="refused || undefined"
          :aria-describedby="refused ? 'post-prompt-error' : undefined"
        />
        <p
          v-if="refused"
          id="post-prompt-error"
          role="alert"
          class="post-editor__error"
        >
          {{ t(REFUSALS[prompt.kind]) }}
        </p>
        <template v-if="prompt.kind === 'image'">
          <label for="post-prompt-caption">
            {{ t('editor.caption-prompt') }}
          </label>
          <input
            id="post-prompt-caption"
            v-model="prompt.caption"
            type="text"
            class="post-editor__input"
            autocomplete="off"
          />
        </template>
        <div class="post-editor__buttons">
          <button type="submit" class="post-editor__button">
            {{ t('editor.apply') }}
          </button>
          <button
            type="button"
            class="post-editor__button"
            @click="closePrompt"
          >
            {{ t('editor.cancel') }}
          </button>
        </div>
      </form>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      hidden
      @change="onFile"
    />

    <EditorContent :editor="editor" class="post-editor__text type-subtitle" />
  </div>
</template>

<style scoped>
.post-editor {
  border: 1px solid #767676;
  border-radius: 4px;
}

/* Stays in reach while a long post is written. */
.post-editor__bar {
  position: sticky;
  top: 0;
  z-index: 2;
  border-bottom: 1px solid #767676;
  border-radius: 4px 4px 0 0;
}

.post-editor__tools {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 6px;
}

.post-editor__tool {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 4px;
  cursor: pointer;
}

.post-editor__tool:hover {
  background: rgba(127, 127, 127, 0.25);
}

/* The line tells the pressed state without relying on the shade alone. */
.post-editor__tool[aria-pressed='true'] {
  background: rgba(127, 127, 127, 0.35);
  box-shadow: inset 0 -3px 0 currentColor;
}

.post-editor__tool:focus-visible {
  outline-offset: -2px;
}

.post-editor__row {
  display: grid;
  gap: 4px;
  padding: 8px 12px 12px;
}

.post-editor__input {
  width: 100%;
  /* Below 16px an iPhone zooms in on the field. */
  font: inherit;
  font-size: 1rem;
  color: inherit;
  padding: 8px 12px;
  border: 1px solid #767676;
  border-radius: 4px;
}

.post-editor__error {
  color: var(--error);
}

.post-editor__buttons {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}

.post-editor__button {
  padding: 6px 16px;
  border: 1px solid currentColor;
  border-radius: 4px;
  cursor: pointer;
}

/* Below the page's fixed corner controls, where they would cover its ends. */
@media only screen and (max-width: 1000px) {
  .post-editor__bar {
    top: 120px;
  }
}

/* On a phone the page's own bar is above it, and the buttons are one row that
   scrolls sideways, which the page's smooth scrolling leaves alone. */
@media only screen and (max-width: 600px) {
  .post-editor__bar {
    top: 80px;
  }

  .post-editor__tools {
    flex-wrap: nowrap;
    overflow-x: auto;
    overscroll-behavior-x: contain;
  }

  .post-editor__tools::-webkit-scrollbar {
    height: 5px;
  }
}

.post-editor__text :deep(.ProseMirror) {
  min-height: 320px;
  padding: 16px;
  overflow-wrap: break-word;
}

.post-editor__text :deep(.ProseMirror:focus-visible) {
  outline-offset: -2px;
}

.post-editor__text :deep(.ProseMirror > * + *) {
  margin-top: 16px;
}

.post-editor__text :deep(h2),
.post-editor__text :deep(h3) {
  font-family: Roboto, sans-serif;
  font-weight: 300;
  line-height: 2rem;
}

.post-editor__text :deep(h2) {
  font-size: 1.5rem;
}

.post-editor__text :deep(h3) {
  font-size: 1.25rem;
}

.post-editor__text :deep(ul),
.post-editor__text :deep(ol) {
  padding-left: 24px;
}

.post-editor__text :deep(blockquote) {
  padding-left: 20px;
  border-left: 3px solid rgba(127, 127, 127, 0.6);
  font-style: italic;
}

.post-editor__text :deep(a) {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.post-editor__text :deep(figure img) {
  display: block;
  max-width: 100%;
  height: auto;
  margin-inline: auto;
}

.post-editor__text :deep(figcaption) {
  margin-top: 8px;
  font-size: 0.875rem;
  text-align: center;
}

.post-editor__text :deep(iframe) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  border: 0;
}

.post-editor__text :deep(.ProseMirror-selectednode) {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.post-editor__text :deep(code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875em;
  background: rgba(127, 127, 127, 0.18);
  border-radius: 3px;
  padding: 1px 4px;
}

.post-editor__text :deep(pre) {
  overflow-x: auto;
  padding: 16px;
  background: rgba(127, 127, 127, 0.18);
  border-radius: 4px;
}

.post-editor__text :deep(pre code) {
  padding: 0;
  background: none;
}
</style>
