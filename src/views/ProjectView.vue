<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onServerPrefetch,
  ref,
  watch,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useTheme } from 'vuetify';

import { loadArticle } from '@/articles';
import HoverText from '@/components/HoverText.vue';
import SiteFooter from '@/components/SiteFooter.vue';
import { projectLinkIcons } from '@/icons';
import { findProject, projectPages } from '@/projects';
import { useUiStore } from '@/stores/ui';
import { loadAds } from '@/util/ads';
import { setHead } from '@/util/head';
import { holdPage } from '@/util/pageSwap';
import { projectHead } from '@/util/seo';

const { t } = useI18n();
const theme = useTheme();
const route = useRoute();
const ui = useUiStore();

/** The project this address names, if it is a project's page. */
const routeSlug = () =>
  route.name === 'project' ? String(route.params.slug) : null;

// Kept while the page slides away, when the route already names the next page.
const slug = ref(String(route.params.slug));

const project = computed(() => {
  // The route only matches the slugs in projects.ts.
  const found = findProject(slug.value);
  if (!found) throw new Error(`No project called "${slug.value}"`);
  return found;
});
const others = computed(() =>
  projectPages.filter((page) => page.slug !== slug.value),
);

const article = ref('');
const articleElement = ref<HTMLElement>();
const failed = ref(false);
const failedOnServer = ref(false);
/** Counts the requests, so that only the latest one is shown. */
let request = 0;
/** Lets the page count as whole again, once the article is in or given up. */
let release = () => {};

async function load(retrying = false) {
  const current = ++request;
  article.value = '';
  failed.value = false;
  release();
  // The router returns a reader to their place only on the whole page.
  release = holdPage();
  try {
    const html = await loadArticle(slug.value);
    if (current === request) article.value = html;
  } catch (error) {
    if (current !== request) return;
    console.error(error);
    failed.value = true;
    // A browser can remember that a file failed to load, and after a deploy
    // the file is gone: asking again isn't enough, so load the page afresh.
    if (retrying && navigator.onLine) window.location.reload();
  }
  // After the article has rendered.
  await nextTick();
  if (current === request) release();
}

// The build renders each page to HTML, and waits for the article.
onServerPrefetch(async () => {
  try {
    article.value = await loadArticle(slug.value);
  } catch (error) {
    // Vue logs the error but carries on rendering. Without its heading the
    // page is rejected by the build, which names the route.
    failedOnServer.value = true;
    throw error;
  }
});
if (!import.meta.env.SSR) void load();

watch(
  article,
  (html) => {
    if (!html) return;
    // A long code block scrolls sideways, so the keyboard must reach it.
    for (const block of articleElement.value?.querySelectorAll('pre') ?? []) {
      block.tabIndex = 0;
    }
    // Ads are requested only once the article is on screen.
    if (routeSlug() === slug.value) loadAds();
  },
  { flush: 'post' },
);

let restoreHead: (() => void) | undefined;

function describePage() {
  restoreHead?.();
  restoreHead = setHead(projectHead(project.value));
}

onMounted(() => {
  describePage();
  ui.loaded = true;
});

watch(routeSlug, (next) => {
  if (!next || next === slug.value) return;
  slug.value = next;
  describePage();
  void load();
});

onBeforeUnmount(() => {
  request++;
  release();
  restoreHead?.();
});
</script>

<template>
  <div
    class="project-page"
    :style="
      theme.current.value.dark
        ? { background: '#212121', color: '#e0e0e0' }
        : { background: '#e0e0e0', color: '#212121' }
    "
  >
    <main class="project-container">
      <div class="project-column">
        <template v-if="!failedOnServer">
          <header>
            <h1 class="type-display-1 font-weight-light" lang="en">
              {{ project.name }}
            </h1>
            <p class="type-title font-weight-light mt-3" lang="en">
              {{ project.summary }}
            </p>
          </header>
          <img
            :key="project.slug"
            class="project-cover"
            :src="project.cover.src"
            :alt="project.cover.alt"
            :width="project.cover.width"
            :height="project.cover.height"
            :style="{
              aspectRatio: `${project.cover.width} / ${project.cover.height}`,
            }"
            lang="en"
          />

          <dl class="project-facts type-subtitle">
            <div>
              <dt class="type-overline">{{ t('project.year') }}</dt>
              <dd>{{ project.year }}</dd>
            </div>
            <div>
              <dt class="type-overline">{{ t('project.status') }}</dt>
              <dd>{{ t(`project.status-${project.status}`) }}</dd>
            </div>
            <div>
              <dt class="type-overline">{{ t('project.technologies') }}</dt>
              <dd lang="en">{{ project.technologies.join(', ') }}</dd>
            </div>
          </dl>

          <ul class="project-links type-subtitle">
            <li v-for="link in project.links" :key="link.url">
              <v-icon
                size="small"
                class="mr-2"
                :icon="projectLinkIcons[link.kind]"
              />
              <HoverText :href="link.url" classes="project-link">
                {{ t(`project.${link.kind}`) }}
              </HoverText>
            </li>
          </ul>
        </template>

        <div v-if="failed" role="alert" class="project-failed type-subtitle">
          <p>{{ t('project.load-failed') }}</p>
          <button type="button" class="project-retry mt-3" @click="load(true)">
            {{ t('project.retry') }}
          </button>
        </div>
        <!-- The only v-html of the site. It is safe because the HTML comes from
             the repository's own Markdown files (build/markdown.ts, with raw
             HTML off), never from a visitor. -->
        <!-- eslint-disable vue/no-v-html -->
        <article
          v-else
          ref="articleElement"
          class="project-article type-subtitle"
          :class="{ 'project-article--loading': !article }"
          lang="en"
          v-html="article"
        />
        <!-- eslint-enable vue/no-v-html -->

        <nav class="project-more" aria-labelledby="project-more-title">
          <h2 id="project-more-title" class="type-headline font-weight-light">
            {{ t('project.more') }}
          </h2>
          <ul class="type-subtitle">
            <li v-for="other in others" :key="other.slug">
              <router-link
                :to="`/projects/${other.slug}`"
                class="project-link--underlined"
                lang="en"
              >
                {{ other.name }}
              </router-link>
            </li>
          </ul>
          <router-link
            :to="{ path: '/', hash: '#projects' }"
            class="project-link--underlined project-back type-title font-weight-light"
          >
            &larr; {{ t('project.back') }}
          </router-link>
        </nav>
      </div>
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.project-page {
  width: 100%;
  min-height: 100vh;
}

.project-container {
  display: flex;
  justify-content: center;
  padding: 120px 24px 0;
}

.project-column {
  width: 100%;
  max-width: 760px;
  /* Lets a long code block scroll instead of widening the column. */
  min-width: 0;
}

.project-cover {
  display: block;
  width: 100%;
  height: auto;
  margin-top: 32px;
}

.project-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 48px;
  margin-top: 32px;
}

.project-facts dt {
  opacity: 0.7;
}

.project-links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 32px;
  margin-top: 24px;
  list-style: none;
}

:deep(.project-link),
.project-link--underlined {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.project-article {
  margin-top: 48px;
  overflow-wrap: break-word;
}

/* Holds the rest of the page down while the article is on its way. */
.project-article--loading {
  min-height: 100vh;
}

.project-article :deep(h2),
.project-article :deep(h3) {
  font-family: Roboto, sans-serif;
  font-weight: 300;
  margin-top: 40px;
}

.project-article :deep(h2) {
  font-size: 1.5rem;
  line-height: 2rem;
}

.project-article :deep(h3) {
  font-size: 1.25rem;
  line-height: 2rem;
}

.project-article :deep(p),
.project-article :deep(ul),
.project-article :deep(ol),
.project-article :deep(pre),
.project-article :deep(blockquote) {
  margin-top: 16px;
}

.project-article :deep(ul),
.project-article :deep(ol),
.project-article :deep(blockquote) {
  padding-left: 24px;
}

.project-article :deep(li) {
  margin-top: 4px;
}

.project-article :deep(a) {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.project-article :deep(img) {
  display: block;
  max-width: 100%;
  height: auto;
}

.project-article :deep(code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875em;
  background: rgba(127, 127, 127, 0.18);
  border-radius: 3px;
  padding: 1px 4px;
}

.project-article :deep(pre) {
  overflow-x: auto;
  padding: 16px;
  background: rgba(127, 127, 127, 0.18);
  border-radius: 4px;
  line-height: 1.5rem;
}

/* The site's scrollbar sets a width only; match it on the sideways one. */
.project-article :deep(pre)::-webkit-scrollbar {
  height: 5px;
}

.project-article :deep(pre code) {
  padding: 0;
  background: none;
  overflow-wrap: normal;
}

.project-failed {
  margin-top: 48px;
}

.project-retry {
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.project-more {
  margin-top: 64px;
}

.project-more ul {
  margin-top: 12px;
  list-style: none;
}

.project-back {
  display: inline-block;
  margin-top: 32px;
}
</style>
