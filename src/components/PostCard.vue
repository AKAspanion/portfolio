<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import type { Post } from '@/posts';
import { postDate } from '@/util/postDate';

defineProps<{ post: Post }>();

const { t, locale } = useI18n();
</script>

<template>
  <article class="post-card">
    <img
      v-if="post.cover"
      class="post-card__cover"
      :src="post.cover.url"
      :alt="post.cover.alt"
      :width="post.cover.width"
      :height="post.cover.height"
      loading="lazy"
    />
    <h2 class="type-headline font-weight-light mt-3" :lang="post.lang">
      <!-- Its ::after covers the card, so the whole card is this one link. -->
      <router-link :to="`/blog/${post.slug}`" class="post-card__link">
        {{ post.title }}
      </router-link>
    </h2>
    <p class="post-card__meta type-subtitle">
      <time v-if="post.publishedAt" :datetime="post.publishedAt.toISOString()">
        {{ postDate(post.publishedAt, locale) }}
      </time>
      <span>{{ t('blog.min-read', { n: post.readingMinutes }) }}</span>
      <span>{{ t(`blog.lang-${post.lang}`) }}</span>
    </p>
    <p class="type-subtitle mt-2" :lang="post.lang">{{ post.excerpt }}</p>
    <ul v-if="post.tags.length" class="post-card__tags type-subtitle mt-2">
      <li v-for="tag in post.tags" :key="tag">
        <router-link
          :to="{ path: '/blog', query: { tag } }"
          class="post-card__tag"
        >
          #{{ tag }}
        </router-link>
      </li>
    </ul>
  </article>
</template>

<style scoped>
.post-card {
  position: relative;
  overflow-wrap: break-word;
}

.post-card__cover {
  display: block;
  width: 100%;
  height: auto;
}

.post-card__link::after {
  content: '';
  position: absolute;
  inset: 0;
}

.post-card:hover .post-card__link {
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* The ring goes round what a click opens. */
.post-card__link:focus-visible {
  outline: none;
}

.post-card:has(.post-card__link:focus-visible) {
  outline: 2px solid currentColor;
  outline-offset: 4px;
}

.post-card__meta,
.post-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0 16px;
  list-style: none;
}

/* Above the card's link, so a tag can be clicked. */
.post-card__tag {
  position: relative;
  z-index: 1;
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
