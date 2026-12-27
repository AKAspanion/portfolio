<script setup lang="ts">
import type { JSONContent } from '@tiptap/vue-3';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  shallowRef,
  watch,
} from 'vue';
import { useI18n } from 'vue-i18n';
import {
  onBeforeRouteLeave,
  onBeforeRouteUpdate,
  useRoute,
  useRouter,
} from 'vue-router';
import { useTheme } from 'vuetify';

import PostEditor from '@/components/PostEditor.vue';
import SignInPanel from '@/components/SignInPanel.vue';
import { useOwner } from '@/composables/useOwner';
import { blogConfigured } from '@/plugins/firebase';
import { POST_LIMITS, type Post, type PostStatus } from '@/posts';
import { useUiStore } from '@/stores/ui';
import { errorCode, sessionEnded } from '@/util/errorCode';
import { setHead } from '@/util/head';
import {
  deletePost,
  getPost,
  publishPost,
  savePost,
  SlugTakenError,
  unpublishPost,
  uploadImage,
  validateDraft,
  type DraftField,
  type PostDraft,
} from '@/util/postsManager';
import { resizeImage } from '@/util/resizeImage';
import { managerHead } from '@/util/seo';
import { slugify } from '@/util/slug';

/** The fields that are one line, or a few, of text. */
const TEXT_FIELDS = [
  { name: 'title', label: 'editor.title' },
  { name: 'slug', label: 'editor.slug' },
  { name: 'excerpt', label: 'editor.excerpt', long: true },
  {
    name: 'seoTitle',
    label: 'editor.seo-title',
    hint: 'editor.seo-hint',
    count: POST_LIMITS.seoTitle,
  },
  {
    name: 'seoDescription',
    label: 'editor.seo-description',
    hint: 'editor.seo-hint',
    count: POST_LIMITS.seoDescription,
    long: true,
  },
] as const satisfies readonly {
  name: DraftField;
  label: string;
  hint?: string;
  count?: number;
  long?: boolean;
}[];
type TextField = (typeof TEXT_FIELDS)[number]['name'];

const { t } = useI18n();
const theme = useTheme();
const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const configured = blogConfigured();
const { state, signIn, signOut } = useOwner();

/* The session */

/** Firebase refused the session, whatever `state` says of it. */
const ended = ref(false);
const isOwner = computed(() => state.value === 'owner' && !ended.value);

async function endSession() {
  ended.value = true;
  try {
    await signOut();
  } catch (error) {
    console.error('Could not sign out', errorCode(error));
  }
}

/** Signs in again, also when the refused session could not be signed out. */
async function resume() {
  await signIn();
  if (state.value === 'owner') ended.value = false;
}

watch(state, (next) => {
  if (next === 'owner') ended.value = false;
});

/* The post */

/** Kept while the page slides away, when the route already names the next. */
const id = ref(String(route.params.id));
interface Form extends Omit<PostDraft, 'id' | 'tags' | 'content'> {
  /** As typed: see parseTags(). */
  tags: string;
}
const form = reactive<Form>({
  title: '',
  slug: '',
  excerpt: '',
  seoTitle: '',
  seoDescription: '',
  cover: null,
  tags: '',
  lang: 'en',
});
const content = shallowRef<JSONContent>({});
const status = ref<PostStatus>('draft');
/** Once the post has been published, for good, its slug is locked. */
const locked = ref(false);
/** Until the owner edits the slug, it follows the title. */
let slugEdited = false;

const loaded = ref(false);
const loadFailed = ref(false);
/** Counts the loads, so that only the latest one is shown. */
let request = 0;

const parseTags = (tags: string) => [
  ...new Set(tags.toLowerCase().match(/[^\s,]+/g)),
];

/** What the form holds, as it is checked and saved. */
function draft(): PostDraft {
  const { cover } = form;
  return {
    id: id.value,
    title: form.title.trim(),
    slug: form.slug.trim(),
    excerpt: form.excerpt.trim(),
    seoTitle: form.seoTitle.trim(),
    seoDescription: form.seoDescription.trim(),
    cover: cover && { ...cover, alt: cover.alt.trim() },
    tags: parseTags(form.tags),
    lang: form.lang,
    content: content.value,
  };
}

/** The draft last loaded or saved, as text to compare with. */
let stored = '';
const hasChanges = () => loaded.value && JSON.stringify(draft()) !== stored;

function fill(post: Post | null) {
  Object.assign(form, {
    title: post?.title ?? '',
    slug: post?.slug ?? '',
    excerpt: post?.excerpt ?? '',
    seoTitle: post?.seoTitle ?? '',
    seoDescription: post?.seoDescription ?? '',
    cover: post?.cover ?? null,
    tags: post?.tags.join(', ') ?? '',
    lang: post?.lang ?? 'en',
  });
  content.value = post?.content ?? {
    type: 'doc',
    content: [{ type: 'paragraph' }],
  };
  status.value = post?.status ?? 'draft';
  locked.value = !!post?.publishedAt;
  slugEdited = !!post && post.slug !== slugify(post.title, post.id);
  stored = JSON.stringify(draft());
}

async function load() {
  const current = ++request;
  loadFailed.value = false;
  try {
    const post = await getPost(id.value);
    if (current !== request) return;
    fill(post);
    loaded.value = true;
  } catch (error) {
    if (current !== request) return;
    console.error('Could not load the post', errorCode(error));
    if (sessionEnded(error)) await endSession();
    else loadFailed.value = true;
  }
}

watch(
  isOwner,
  (owner) => {
    // After a session that ended, the form still holds what was typed.
    if (owner && configured && !loaded.value) void load();
  },
  { immediate: true },
);

/* What is wrong with it */

/** From the first attempt to save on, until it succeeds. */
const checked = ref(false);
/** The slug another post turned out to have. */
const takenSlug = ref<string | null>(null);

const errors = computed(() => {
  const found = new Map<DraftField, string>();
  if (takenSlug.value === form.slug.trim()) {
    found.set('slug', t('editor.slug-taken'));
  }
  if (checked.value) {
    for (const { field, key, max } of validateDraft(draft())) {
      found.set(field, t(`editor.${key}`, { max: max ?? 0 }));
    }
  }
  return found;
});

const page = ref<HTMLElement>();

async function focusFirstError() {
  await nextTick();
  page.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}

function edit(name: TextField, value: string) {
  form[name] = value;
  if (name === 'slug') slugEdited = true;
  if (name === 'title' && !slugEdited && !locked.value) {
    form.slug = value.trim() ? slugify(value, id.value) : '';
  }
}

/**
 * The page's smooth scrolling takes every wheel turn that reaches the window,
 * so a text longer than its box keeps its own.
 */
function onWheel(e: WheelEvent) {
  const el = e.currentTarget as HTMLElement;
  if (el.scrollHeight > el.clientHeight) e.stopPropagation();
}

/* The actions */

type Failure =
  'save-failed' | 'publish-failed' | 'unpublish-failed' | 'delete-failed';

/** One action at a time, so that a second click starts nothing. */
const busy = ref(false);
const saved = ref(false);
const failure = ref<Failure | null>(null);
const coverUploading = ref(false);
let gone = false;

// Said of the form as it was saved.
watch([form, content], () => (saved.value = false));

async function run(action: () => Promise<void>) {
  if (busy.value) return;
  busy.value = true;
  saved.value = false;
  failure.value = null;
  try {
    await action();
  } finally {
    busy.value = false;
  }
}

async function fail(key: Failure, what: string, error: unknown) {
  console.error(what, errorCode(error));
  if (sessionEnded(error)) await endSession();
  else failure.value = key;
}

/** Saves the form as it is now. Gives what was saved, or null. */
async function store(): Promise<PostDraft | null> {
  const saving = draft();
  takenSlug.value = null;
  checked.value = true;
  if (validateDraft(saving).length) {
    await focusFirstError();
    return null;
  }
  // What is typed from here on is not in it.
  const snapshot = JSON.stringify(saving);
  try {
    await savePost(saving);
  } catch (error) {
    if (error instanceof SlugTakenError) {
      takenSlug.value = saving.slug;
      await focusFirstError();
    } else {
      await fail('save-failed', 'Could not save the post', error);
    }
    return null;
  }
  stored = snapshot;
  checked.value = false;
  return saving;
}

const save = () =>
  run(async () => {
    if (await store()) saved.value = !hasChanges();
  });

const publish = () =>
  run(async () => {
    const post = await store();
    if (!post) return;
    try {
      await publishPost(post.id);
    } catch (error) {
      await fail('publish-failed', 'Could not publish the post', error);
      return;
    }
    status.value = 'published';
    locked.value = true;
    // The title may have taken the slug along since it was saved.
    form.slug = post.slug;
  });

const unpublish = () =>
  run(async () => {
    try {
      await unpublishPost(id.value);
      status.value = 'draft';
    } catch (error) {
      await fail('unpublish-failed', 'Could not unpublish the post', error);
    }
  });

const remove = () =>
  run(async () => {
    // Its image would arrive after the others had been deleted.
    if (coverUploading.value) return;
    if (!window.confirm(t('editor.confirm-delete'))) return;
    let imagesLeft: boolean;
    try {
      ({ imagesLeft } = await deletePost(id.value));
    } catch (error) {
      await fail('delete-failed', 'Could not delete the post', error);
      return;
    }
    if (gone) return;
    // Nothing is left to save, so nothing is asked on the way out.
    loaded.value = false;
    await router.push({
      name: 'blog-manage',
      query: imagesLeft ? { left: 'images' } : {},
    });
  });

/* The images */

const coverFailed = ref(false);
const bodyFailed = ref(false);
const coverAlt = ref<HTMLInputElement>();

async function onCover(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  // So that picking the same file again is a change too.
  input.value = '';
  if (!file || coverUploading.value) return;
  coverUploading.value = true;
  coverFailed.value = false;
  try {
    const { blob, width, height } = await resizeImage(file);
    const { url, path } = await uploadImage(id.value, blob);
    form.cover = { url, path, alt: '', width, height };
    await nextTick();
    coverAlt.value?.focus();
  } catch (error) {
    console.error('Could not upload the cover', errorCode(error));
    coverFailed.value = true;
  } finally {
    coverUploading.value = false;
  }
}

function onBody(next: JSONContent) {
  content.value = next;
  bodyFailed.value = false;
}

/* Leaving */

const mayLeave = () => !hasChanges() || window.confirm(t('editor.unsaved'));

onBeforeRouteLeave(mayLeave);
// Back and Forward can go straight from one post to another.
onBeforeRouteUpdate((to) => {
  if (to.params.id === id.value) return true;
  // What is under way belongs to this post.
  return !busy.value && !coverUploading.value && mayLeave();
});
watch(
  () => route.name === 'blog-editor' && String(route.params.id),
  (next) => {
    if (!next || next === id.value) return;
    id.value = next;
    loaded.value = false;
    checked.value = false;
    takenSlug.value = null;
    saved.value = false;
    failure.value = null;
    coverFailed.value = false;
    bodyFailed.value = false;
    if (isOwner.value) void load();
  },
);

function onBeforeUnload(e: BeforeUnloadEvent) {
  if (hasChanges()) e.preventDefault();
}

let restoreHead: (() => void) | undefined;

onMounted(() => {
  restoreHead = setHead(managerHead(t('manage.title')));
  ui.loaded = true;
  window.addEventListener('beforeunload', onBeforeUnload);
});

onBeforeUnmount(() => {
  gone = true;
  request++;
  window.removeEventListener('beforeunload', onBeforeUnload);
  restoreHead?.();
});
</script>

<template>
  <div
    ref="page"
    class="editor-page"
    :style="
      theme.current.value.dark
        ? { background: '#212121', color: '#e0e0e0', '--error': '#ffa8bd' }
        : { background: '#e0e0e0', color: '#212121', '--error': '#b00020' }
    "
  >
    <main class="editor-column">
      <router-link :to="{ name: 'blog-manage' }" class="editor-link">
        &larr; {{ t('manage.title') }}
      </router-link>

      <p v-if="!configured" class="type-title font-weight-light mt-6">
        {{ t('blog.unavailable') }}
      </p>

      <SignInPanel
        v-else-if="!isOwner"
        :state="state"
        :ended="ended"
        :sign-in="resume"
      />

      <div v-else-if="loadFailed" role="alert" class="type-subtitle mt-6">
        <p>{{ t('blog.load-error') }}</p>
        <button type="button" class="editor-link mt-3" @click="load">
          {{ t('blog.try-again') }}
        </button>
      </div>

      <div v-else-if="!loaded" class="mt-6">
        <v-progress-circular indeterminate :aria-label="t('a11y.loading')" />
      </div>

      <!-- Hidden, not taken out, while the owner signs in again: it keeps what
           was typed. -->
      <div v-if="loaded" v-show="isOwner" class="type-subtitle">
        <h1 class="editor-heading type-display-1 font-weight-light mt-6">
          {{ form.title || t('manage.new-post') }}
        </h1>

        <div v-for="field in TEXT_FIELDS" :key="field.name" class="editor-row">
          <label :for="`post-${field.name}`">{{ t(field.label) }}</label>
          <component
            :is="'long' in field ? 'textarea' : 'input'"
            :id="`post-${field.name}`"
            class="editor-input"
            :type="'long' in field ? undefined : 'text'"
            :rows="'long' in field ? 4 : undefined"
            :value="form[field.name]"
            :lang="field.name === 'slug' ? undefined : form.lang"
            :readonly="field.name === 'slug' && locked"
            autocomplete="off"
            :aria-invalid="errors.has(field.name) || undefined"
            :aria-describedby="`post-${field.name}-about`"
            @input="edit(field.name, ($event.target as HTMLInputElement).value)"
            @wheel="onWheel"
          />
          <div :id="`post-${field.name}-about`">
            <p v-if="errors.has(field.name)" role="alert" class="editor-error">
              {{ errors.get(field.name) }}
            </p>
            <p v-if="field.name === 'slug' && locked">
              {{ t('editor.slug-locked') }}
            </p>
            <template v-if="'count' in field">
              <p>
                {{
                  t('editor.chars', {
                    n: form[field.name].length,
                    max: field.count,
                  })
                }}
              </p>
              <p>{{ t(field.hint) }}</p>
            </template>
          </div>
        </div>

        <div class="editor-row">
          <label for="post-cover">{{ t('editor.cover') }}</label>
          <input
            id="post-cover"
            type="file"
            accept="image/*"
            class="editor-input"
            @change="onCover"
          />
          <v-progress-circular
            v-if="coverUploading"
            indeterminate
            size="24"
            width="2"
            :aria-label="t('a11y.loading')"
          />
          <p v-if="coverFailed" role="alert" class="editor-error">
            {{ t('editor.upload-failed') }}
          </p>
        </div>

        <div v-if="form.cover" class="editor-row">
          <img
            class="editor-cover"
            :src="form.cover.url"
            :alt="form.cover.alt"
            :width="form.cover.width"
            :height="form.cover.height"
          />
          <div>
            <button
              type="button"
              class="editor-link"
              @click="form.cover = null"
            >
              {{ t('editor.remove-cover') }}
            </button>
          </div>
          <label for="post-cover-alt">{{ t('editor.cover-alt') }}</label>
          <input
            id="post-cover-alt"
            ref="coverAlt"
            v-model="form.cover.alt"
            type="text"
            class="editor-input"
            :lang="form.lang"
            autocomplete="off"
            :aria-invalid="errors.has('coverAlt') || undefined"
            aria-describedby="post-cover-alt-about"
          />
          <div id="post-cover-alt-about">
            <p v-if="errors.has('coverAlt')" role="alert" class="editor-error">
              {{ errors.get('coverAlt') }}
            </p>
          </div>
        </div>

        <div class="editor-row">
          <label for="post-tags">{{ t('editor.tags') }}</label>
          <input
            id="post-tags"
            v-model="form.tags"
            type="text"
            class="editor-input"
            autocapitalize="none"
            autocomplete="off"
            :aria-invalid="errors.has('tags') || undefined"
            aria-describedby="post-tags-about"
          />
          <div id="post-tags-about">
            <p v-if="errors.has('tags')" role="alert" class="editor-error">
              {{ errors.get('tags') }}
            </p>
            <p v-else>{{ t('editor.bad-tag') }}</p>
          </div>
        </div>

        <div class="editor-row">
          <label for="post-lang">{{ t('editor.lang') }}</label>
          <select id="post-lang" v-model="form.lang" class="editor-input">
            <option value="en">{{ t('blog.lang-en') }}</option>
            <option value="hi">{{ t('blog.lang-hi') }}</option>
          </select>
        </div>

        <div class="editor-row">
          <h2 class="type-subtitle">{{ t('editor.body') }}</h2>
          <PostEditor
            :key="id"
            :model-value="content"
            :post-id="id"
            :lang="form.lang"
            @update:model-value="onBody"
            @upload-error="bodyFailed = true"
          />
          <p v-if="bodyFailed" role="alert" class="editor-error">
            {{ t('editor.upload-failed') }}
          </p>
        </div>

        <div class="editor-actions mt-8">
          <button
            type="button"
            class="editor-button"
            :aria-disabled="busy"
            @click="save"
          >
            {{ t('editor.save') }}
          </button>
          <button
            v-if="status === 'draft'"
            type="button"
            class="editor-button"
            :aria-disabled="busy"
            @click="publish"
          >
            {{ t('editor.publish') }}
          </button>
          <button
            v-else
            type="button"
            class="editor-button"
            :aria-disabled="busy"
            @click="unpublish"
          >
            {{ t('editor.unpublish') }}
          </button>
          <button
            type="button"
            class="editor-button editor-error"
            :aria-disabled="busy || coverUploading"
            @click="remove"
          >
            {{ t('editor.delete') }}
          </button>
          <p role="status">
            {{ t(`manage.${status}`) }}
            <template v-if="saved"> &middot; {{ t('editor.saved') }}</template>
          </p>
        </div>
        <p v-if="failure" role="alert" class="editor-error mt-3">
          {{ t(`editor.${failure}`) }}
        </p>
      </div>
    </main>
  </div>
</template>

<style scoped>
.editor-page {
  width: 100%;
  min-height: 100vh;
  /* Room for the fixed controls at the bottom. */
  padding: 120px 24px;
}

.editor-column {
  max-width: 760px;
  margin-inline: auto;
}

.editor-heading {
  overflow-wrap: anywhere;
}

.editor-link {
  display: inline-block;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.editor-row {
  display: grid;
  /* Lets a long code block scroll instead of widening the column. */
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  margin-top: 24px;
}

.editor-input {
  width: 100%;
  font: inherit;
  /* Below 16px an iPhone zooms in on the field. */
  font-size: 1rem;
  color: inherit;
  padding: 8px 12px;
  border: 1px solid #767676;
  border-radius: 4px;
}

.editor-input[readonly] {
  border-style: dashed;
}

.editor-input[aria-invalid='true'] {
  border-color: var(--error);
}

textarea.editor-input {
  resize: vertical;
  field-sizing: content;
  min-height: 7rem;
}

.editor-error {
  color: var(--error);
}

.editor-cover {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: 240px;
}

.editor-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.editor-button {
  padding: 6px 16px;
  border: 1px solid currentColor;
  border-radius: 4px;
  cursor: pointer;
}

.editor-button[aria-disabled='true'] {
  cursor: default;
  opacity: 0.6;
}
</style>
