<script lang="ts">
import type { Router } from 'vue-router';

import type { PostPage } from '@/posts';

/**
 * The posts loaded so far, by tag ('' for all), for the visit: Back from a post
 * finds the same cards. One per app, which the router stands for.
 */
const visits = new WeakMap<Router, Map<string, PostPage>>();
</script>

<script setup lang="ts">
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useTheme } from 'vuetify';

import PostCard from '@/components/PostCard.vue';
import SiteFooter from '@/components/SiteFooter.vue';
import { blogConfigured } from '@/plugins/firebase';
import { listPublished, type Post, type PostCursor } from '@/posts';
import { useUiStore } from '@/stores/ui';
import { loadAds, reloadIfAdsLoaded } from '@/util/ads';
import { setHead } from '@/util/head';
import { holdPage } from '@/util/pageSwap';
import { listHead, listJsonLd } from '@/util/seo';

const { t } = useI18n();
const theme = useTheme();
const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const configured = blogConfigured();
const loadedPages = visits.get(router) ?? new Map<string, PostPage>();
visits.set(router, loadedPages);

/** The tag the address filters by, or null once it names another page. */
function routeTag(): string | undefined | null {
  if (route.name !== 'blog') return null;
  return [route.query.tag].flat()[0] || undefined;
}

// Kept while the page slides away, when the route already names the next page.
const tag = ref(routeTag() ?? undefined);

// Shallow: the cursor is Firestore's own object, which mustn't be wrapped.
const posts = shallowRef<Post[]>([]);
const cursor = shallowRef<PostCursor | null>(null);
const loading = ref(false);
const failed = ref(false);
/** Counts the requests, so that only the latest one is shown. */
let request = 0;
/** Lets the page count as whole again, once the posts are in or given up. */
let release = () => {};
let adsRequested = false;

let restoreHead: (() => void) | undefined;

function describePage() {
  restoreHead?.();
  const meta = listHead({ tag: tag.value });
  restoreHead = setHead(
    posts.value.length ? { ...meta, jsonLd: listJsonLd(posts.value) } : meta,
  );
}

/** What follows once the posts, or their absence, are on screen. */
async function settle(current: number) {
  await nextTick();
  if (current !== request) return;
  release();
  if (routeTag() === null) return;
  // A screen without posts must carry no ads.
  if (!posts.value.length) {
    reloadIfAdsLoaded();
    return;
  }
  describePage();
  if (!adsRequested) {
    adsRequested = true;
    loadAds();
  }
}

/** Fetches the first page, or the one after the posts on screen. */
async function fetchPage() {
  // A second click before the button is disabled.
  if (loading.value) return;
  const current = ++request;
  const key = tag.value ?? '';
  const after = cursor.value;
  loading.value = true;
  failed.value = false;
  // The router returns a reader to their place only on the whole page.
  if (!posts.value.length) {
    release();
    release = holdPage();
  }
  try {
    const page = await listPublished({
      tag: tag.value,
      ...(after && { after }),
    });
    if (current !== request) return;
    posts.value = [...posts.value, ...page.posts];
    cursor.value = page.cursor;
    loadedPages.set(key, { posts: posts.value, cursor: page.cursor });
    loading.value = false;
  } catch (error) {
    if (current !== request) return;
    const { code, name } = error as { code?: string; name?: string };
    console.error(code ?? name);
    loading.value = false;
    failed.value = true;
    await nextTick();
    if (current !== request) return;
    release();
    // A screen without posts must carry no ads; cards on screen keep theirs.
    if (!posts.value.length && routeTag() !== null) reloadIfAdsLoaded();
    return;
  }
  await settle(current);
}

/** Shows the list for the current tag, from memory when it was loaded. */
function show() {
  release();
  const loaded = loadedPages.get(tag.value ?? '');
  posts.value = loaded?.posts ?? [];
  cursor.value = loaded?.cursor ?? null;
  loading.value = false;
  failed.value = false;
  if (loaded) void settle(++request);
  else void fetchPage();
}

if (configured) show();
else reloadIfAdsLoaded();

onMounted(() => {
  describePage();
  ui.loaded = true;
});

watch(routeTag, (next) => {
  if (next === null || next === tag.value) return;
  tag.value = next;
  if (configured) show();
  describePage();
});

onBeforeUnmount(() => {
  request++;
  release();
  restoreHead?.();
});
</script>

<template>
  <div
    class="blog-page"
    :style="
      theme.current.value.dark
        ? { background: '#212121', color: '#e0e0e0' }
        : { background: '#e0e0e0', color: '#212121' }
    "
  >
    <main class="blog-container">
      <div class="blog-column">
        <h1 class="type-display-1 font-weight-light">{{ t('blog.title') }}</h1>

        <p v-if="!configured" class="type-title font-weight-light mt-6">
          {{ t('blog.unavailable') }}
        </p>

        <template v-else>
          <div v-if="tag" class="mt-6">
            <h2 class="type-title font-weight-light">
              {{ t('blog.tagged', { tag }) }}
            </h2>
            <router-link to="/blog" class="blog-link type-subtitle">
              {{ t('blog.clear-tag') }}
            </router-link>
          </div>

          <ul v-if="posts.length" class="blog-posts">
            <li v-for="post in posts" :key="post.id">
              <PostCard :post="post" />
            </li>
          </ul>

          <div
            v-else-if="loading"
            class="blog-posts"
            aria-busy="true"
            aria-live="polite"
          >
            <div
              v-for="n in 3"
              :key="n"
              class="post-skeleton"
              aria-hidden="true"
            >
              <div class="post-skeleton__cover" />
              <div class="post-skeleton__line" />
              <div class="post-skeleton__line post-skeleton__line--short" />
            </div>
          </div>

          <p v-else-if="!failed" class="type-title font-weight-light mt-6">
            {{ t('blog.empty') }}
          </p>

          <div v-if="failed" role="alert" class="type-subtitle mt-6">
            <p>{{ t('blog.load-error') }}</p>
            <button type="button" class="blog-link mt-3" @click="fetchPage">
              {{ t('blog.try-again') }}
            </button>
          </div>
          <button
            v-else-if="cursor"
            type="button"
            class="blog-link type-title font-weight-light mt-12"
            :disabled="loading"
            @click="fetchPage"
          >
            {{ t('blog.load-more') }}
          </button>
        </template>
      </div>
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.blog-page {
  width: 100%;
  min-height: 100vh;
}

.blog-container {
  display: flex;
  justify-content: center;
  padding: 120px 24px 0;
}

.blog-column {
  width: 100%;
  max-width: 760px;
  min-width: 0;
}

.blog-posts {
  display: grid;
  gap: 48px;
  margin-top: 32px;
  list-style: none;
}

.blog-link {
  display: inline-block;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.blog-link:disabled {
  cursor: default;
  opacity: 0.6;
}

.post-skeleton__cover,
.post-skeleton__line {
  background: rgba(127, 127, 127, 0.25);
  border-radius: 4px;
  animation: post-skeleton 1.4s ease-in-out infinite alternate;
}

.post-skeleton__cover {
  aspect-ratio: 16 / 9;
}

.post-skeleton__line {
  height: 20px;
  margin-top: 16px;
}

.post-skeleton__line--short {
  width: 60%;
}

@keyframes post-skeleton {
  to {
    opacity: 0.5;
  }
}
</style>
