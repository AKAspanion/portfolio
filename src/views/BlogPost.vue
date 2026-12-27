<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useTheme } from 'vuetify';

import SiteFooter from '@/components/SiteFooter.vue';
import { blogConfigured } from '@/plugins/firebase';
import { getPublishedBySlug, type Post } from '@/posts';
import { useUiStore } from '@/stores/ui';
import { loadAds, reloadIfAdsLoaded } from '@/util/ads';
import { readEmbeddedPost, setHead } from '@/util/head';
import { holdPage } from '@/util/pageSwap';
import { postDate } from '@/util/postDate';
import { renderPost } from '@/util/renderPost';
import {
  BLOG_DESCRIPTION,
  BLOG_TITLE,
  FEED_URL,
  postHead,
  postUrl,
} from '@/util/seo';
import NotFound from '@/views/NotFound.vue';

const DAY_MS = 24 * 60 * 60 * 1000;

const { t, locale } = useI18n();
const theme = useTheme();
const route = useRoute();
const ui = useUiStore();

const configured = blogConfigured();

/** The post this address names, or null once it names another page. */
const routeSlug = () =>
  route.name === 'blog-post' ? String(route.params.slug) : null;

// Kept while the page slides away, when the route already names the next page.
const slug = ref(String(route.params.slug));

// Shallow: the post is shown as it came.
const post = shallowRef<Post | null>(null);
const html = ref('');
const missing = ref(false);
const failed = ref(false);
const article = ref<HTMLElement>();
/** Counts the requests, so that only the latest one is shown. */
let request = 0;
/** Lets the page count as whole again, once the post is in or given up. */
let release = () => {};

const updated = computed(() => {
  const { publishedAt, updatedAt } = post.value ?? {};
  return publishedAt &&
    updatedAt &&
    updatedAt.getTime() - publishedAt.getTime() > DAY_MS
    ? updatedAt
    : null;
});

/** '', 'copied', or the address when it couldn't be copied. */
const shared = ref('');

async function share() {
  if (!post.value) return;
  const { title } = post.value;
  const url = postUrl(post.value.slug);
  shared.value = '';
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      // The reader closed the share sheet.
      if ((error as Error).name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    shared.value = 'copied';
  } catch (error) {
    console.error((error as Error).name);
    shared.value = url;
  }
}

let restoreHead: (() => void) | undefined;

function leaveHead() {
  restoreHead?.();
  restoreHead = undefined;
}

function describePage() {
  leaveHead();
  restoreHead = setHead(
    post.value
      ? postHead(post.value)
      : {
          // Until the post is in: the start of the app set the home page's head.
          title: BLOG_TITLE,
          description: BLOG_DESCRIPTION,
          canonical: postUrl(encodeURIComponent(slug.value)),
          robots: null,
          tags: [],
          jsonLd: [],
          feed: FEED_URL,
        },
  );
}

async function load() {
  const current = ++request;
  release();
  // The router returns a reader to their place only on the whole page.
  release = configured ? holdPage() : () => {};
  post.value = null;
  html.value = '';
  failed.value = false;
  shared.value = '';
  if (missing.value) {
    missing.value = false;
    // NotFound puts the head back as it goes, before this page sets its own.
    await nextTick();
    if (current !== request) return;
  }
  describePage();
  if (!configured) {
    // A screen without a post must carry no ads, here and below.
    reloadIfAdsLoaded();
    return;
  }

  try {
    const found =
      readEmbeddedPost(slug.value) ?? (await getPublishedBySlug(slug.value));
    if (current !== request) return;
    const here = routeSlug() === slug.value;
    if (found) {
      html.value = renderPost(found.content);
      post.value = found;
      if (here) describePage();
    } else if (here) {
      // NotFound sets its own head, over the one this page found.
      leaveHead();
      missing.value = true;
    }
    await nextTick();
    if (current !== request) return;
    // A long code block scrolls sideways, so the keyboard must reach it.
    for (const block of article.value?.querySelectorAll('pre') ?? []) {
      block.tabIndex = 0;
    }
    release();
    if (routeSlug() !== slug.value) return;
    // Ads are requested only once the post is on screen, and none stay on a
    // screen without one.
    if (found) loadAds();
    else reloadIfAdsLoaded();
  } catch (error) {
    if (current !== request) return;
    const { code, name } = error as { code?: string; name?: string };
    console.error(code ?? name);
    failed.value = true;
    await nextTick();
    if (current !== request) return;
    release();
    if (routeSlug() === slug.value) reloadIfAdsLoaded();
  }
}

// In setup, so that an embedded post is there on the first render.
void load();

onMounted(() => {
  ui.loaded = true;
});

watch(routeSlug, (next) => {
  if (!next || next === slug.value) return;
  slug.value = next;
  void load();
});

onBeforeUnmount(() => {
  request++;
  release();
  leaveHead();
});
</script>

<template>
  <div
    class="blog-post"
    :class="{ 'blog-post--dark': theme.current.value.dark }"
    :style="
      theme.current.value.dark
        ? { background: '#212121', color: '#e0e0e0' }
        : { background: '#e0e0e0', color: '#212121' }
    "
  >
    <NotFound v-if="missing" />
    <template v-else>
      <main class="blog-container">
        <div class="blog-column">
          <router-link to="/blog" class="blog-link type-subtitle">
            &larr; {{ t('blog.back') }}
          </router-link>

          <p v-if="!configured" class="type-title font-weight-light mt-6">
            {{ t('blog.unavailable') }}
          </p>

          <div v-else-if="failed" role="alert" class="type-subtitle mt-6">
            <p>{{ t('blog.load-error') }}</p>
            <button type="button" class="blog-link mt-3" @click="load">
              {{ t('blog.try-again') }}
            </button>
          </div>

          <div v-else-if="!post" class="blog-loading" aria-busy="true">
            <div v-for="n in 4" :key="n" class="blog-loading__line" />
          </div>

          <template v-else>
            <header class="mt-6">
              <h1 class="type-display-1 font-weight-light" :lang="post.lang">
                {{ post.title }}
              </h1>
              <p class="blog-meta type-subtitle mt-3">
                <time
                  v-if="post.publishedAt"
                  :datetime="post.publishedAt.toISOString()"
                >
                  {{ postDate(post.publishedAt, locale) }}
                </time>
                <span v-if="updated">
                  {{ t('blog.updated', { date: postDate(updated, locale) }) }}
                </span>
                <span>
                  {{ t('blog.min-read', { n: post.readingMinutes }) }}
                </span>
              </p>
              <ul v-if="post.tags.length" class="blog-meta type-subtitle">
                <li v-for="tag in post.tags" :key="tag">
                  <router-link
                    :to="{ path: '/blog', query: { tag } }"
                    class="blog-link"
                  >
                    #{{ tag }}
                  </router-link>
                </li>
              </ul>
              <div class="blog-meta type-subtitle mt-3">
                <button type="button" class="blog-link" @click="share">
                  {{ t('blog.share') }}
                </button>
                <span role="status">
                  {{ shared === 'copied' ? t('blog.link-copied') : shared }}
                </span>
              </div>
            </header>

            <img
              v-if="post.cover"
              :key="post.cover.url"
              class="blog-cover"
              :src="post.cover.url"
              :alt="post.cover.alt"
              :width="post.cover.width"
              :height="post.cover.height"
              fetchpriority="high"
            />

            <!-- The blog's only v-html: renderPost() rebuilds the stored
                 document from what a post may hold, and escapes every value. -->
            <!-- eslint-disable vue/no-v-html -->
            <article
              ref="article"
              class="blog-body type-subtitle"
              :lang="post.lang"
              v-html="html"
            />
            <!-- eslint-enable vue/no-v-html -->
          </template>
        </div>
      </main>
      <SiteFooter />
    </template>
  </div>
</template>

<style scoped>
.blog-post {
  --code-keyword: #82104f;
  --code-string: #0b4a22;
  --code-comment: #424242;
  --code-number: #0a3a80;
  --code-title: #451a85;
  width: 100%;
  min-height: 100vh;
}

.blog-post--dark {
  --code-keyword: #ffa8bd;
  --code-string: #a8e0a3;
  --code-comment: #bdbdbd;
  --code-number: #9ecbff;
  --code-title: #d4bbff;
}

.blog-container {
  display: flex;
  justify-content: center;
  padding: 120px 24px 0;
}

.blog-column {
  width: 100%;
  max-width: 760px;
  /* Lets a long code block scroll instead of widening the column. */
  min-width: 0;
  overflow-wrap: break-word;
}

.blog-link {
  display: inline-block;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.blog-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0 16px;
  list-style: none;
}

.blog-cover {
  display: block;
  width: 100%;
  height: auto;
  margin-top: 32px;
}

.blog-loading {
  min-height: 100vh;
  margin-top: 32px;
}

.blog-loading__line {
  height: 20px;
  margin-top: 16px;
  background: rgba(127, 127, 127, 0.25);
  border-radius: 4px;
}

/* A comfortable measure for reading: about 70 characters a line. */
.blog-body {
  max-width: 62ch;
  margin: 48px auto 0;
  font-size: 1.0625rem;
}

.blog-body :deep(h2),
.blog-body :deep(h3) {
  font-family: Roboto, sans-serif;
  font-weight: 300;
  line-height: 2rem;
  margin-top: 40px;
}

.blog-body :deep(h2) {
  font-size: 1.5rem;
}

.blog-body :deep(h3) {
  font-size: 1.25rem;
}

.blog-body :deep(p),
.blog-body :deep(ul),
.blog-body :deep(ol),
.blog-body :deep(pre),
.blog-body :deep(figure),
.blog-body :deep(hr),
.blog-body :deep([data-youtube-video]) {
  margin-top: 16px;
}

.blog-body :deep(ul),
.blog-body :deep(ol) {
  padding-left: 24px;
}

.blog-body :deep(li) {
  margin-top: 4px;
}

/* The editor puts an item's text in a paragraph. */
.blog-body :deep(li > p:first-child) {
  margin-top: 0;
}

.blog-body :deep(blockquote) {
  margin-top: 24px;
  padding-left: 20px;
  border-left: 3px solid rgba(127, 127, 127, 0.6);
  font-style: italic;
}

.blog-body :deep(a) {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.blog-body :deep(figure img) {
  display: block;
  max-width: 100%;
  height: auto;
  margin-inline: auto;
}

.blog-body :deep(figcaption) {
  margin-top: 8px;
  font-size: 0.875rem;
  text-align: center;
  opacity: 0.8;
}

.blog-body :deep(iframe) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  border: 0;
}

.blog-body :deep(code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875em;
  background: rgba(127, 127, 127, 0.18);
  border-radius: 3px;
  padding: 1px 4px;
}

.blog-body :deep(pre) {
  overflow-x: auto;
  padding: 16px;
  background: rgba(127, 127, 127, 0.18);
  border-radius: 4px;
  line-height: 1.5rem;
}

/* The site's scrollbar sets a width only; match it on the sideways one. */
.blog-body :deep(pre)::-webkit-scrollbar {
  height: 5px;
}

.blog-body :deep(pre code) {
  padding: 0;
  background: none;
  overflow-wrap: normal;
}

.blog-body :deep(.hljs-keyword),
.blog-body :deep(.hljs-selector-tag),
.blog-body :deep(.hljs-literal),
.blog-body :deep(.hljs-name) {
  color: var(--code-keyword);
}

.blog-body :deep(.hljs-string),
.blog-body :deep(.hljs-regexp),
.blog-body :deep(.hljs-addition) {
  color: var(--code-string);
}

.blog-body :deep(.hljs-comment),
.blog-body :deep(.hljs-quote),
.blog-body :deep(.hljs-meta) {
  color: var(--code-comment);
  font-style: italic;
}

.blog-body :deep(.hljs-number),
.blog-body :deep(.hljs-attr),
.blog-body :deep(.hljs-attribute),
.blog-body :deep(.hljs-variable),
.blog-body :deep(.hljs-symbol) {
  color: var(--code-number);
}

.blog-body :deep(.hljs-title),
.blog-body :deep(.hljs-section),
.blog-body :deep(.hljs-type),
.blog-body :deep(.hljs-built_in),
.blog-body :deep(.hljs-deletion) {
  color: var(--code-title);
}

.blog-body :deep(.hljs-emphasis) {
  font-style: italic;
}

.blog-body :deep(.hljs-strong) {
  font-weight: 700;
}
</style>
