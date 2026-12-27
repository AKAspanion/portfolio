<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useTheme } from 'vuetify';

import SignInPanel from '@/components/SignInPanel.vue';
import { useOwner } from '@/composables/useOwner';
import { blogConfigured } from '@/plugins/firebase';
import type { Post } from '@/posts';
import { useUiStore } from '@/stores/ui';
import { errorCode, sessionEnded } from '@/util/errorCode';
import { setHead } from '@/util/head';
import { postDate } from '@/util/postDate';
import { listAll, newPostId } from '@/util/postsManager';
import { managerHead } from '@/util/seo';

const { t, locale } = useI18n();
const theme = useTheme();
const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const configured = blogConfigured();
const { state, signIn, signOut } = useOwner();

/** Firebase refused the session, whatever `state` says of it. */
const ended = ref(false);
const isOwner = computed(() => state.value === 'owner' && !ended.value);

/** null until they are in. */
const posts = shallowRef<Post[] | null>(null);
const loading = ref(false);
const failed = ref(false);
const signOutFailed = ref(false);
/** The editor sends the owner here once it has deleted a post. */
const imagesLeft = route.query.left === 'images';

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

async function load() {
  if (loading.value) return;
  loading.value = true;
  failed.value = false;
  try {
    posts.value = await listAll();
  } catch (error) {
    console.error('Could not load the posts', errorCode(error));
    if (sessionEnded(error)) await endSession();
    else failed.value = true;
  } finally {
    loading.value = false;
  }
}

async function onSignOut() {
  signOutFailed.value = false;
  try {
    await signOut();
  } catch (error) {
    console.error('Could not sign out', errorCode(error));
    signOutFailed.value = true;
  }
}

function openNewPost() {
  void router.push({ name: 'blog-editor', params: { id: newPostId() } });
}

watch(state, (next) => {
  if (next === 'owner') ended.value = false;
});
watch(
  isOwner,
  (owner) => {
    posts.value = null;
    if (owner && configured) void load();
  },
  { immediate: true },
);

let restoreHead: (() => void) | undefined;

onMounted(() => {
  restoreHead = setHead(managerHead(t('manage.title')));
  ui.loaded = true;
  // Said once: a reload mustn't say it again.
  if (imagesLeft) void router.replace({ name: 'blog-manage' });
});

onBeforeUnmount(() => restoreHead?.());
</script>

<template>
  <div
    class="manage-page"
    :style="
      theme.current.value.dark
        ? { background: '#212121', color: '#e0e0e0' }
        : { background: '#e0e0e0', color: '#212121' }
    "
  >
    <main class="manage-column">
      <h1 class="type-display-1 font-weight-light">{{ t('manage.title') }}</h1>

      <p v-if="imagesLeft" role="alert" class="type-subtitle mt-6">
        {{ t('editor.images-left') }}
      </p>

      <p v-if="!configured" class="type-title font-weight-light mt-6">
        {{ t('blog.unavailable') }}
      </p>

      <SignInPanel
        v-else-if="!isOwner"
        :state="state"
        :ended="ended"
        :sign-in="resume"
      />

      <template v-else>
        <div class="manage-actions type-subtitle mt-6">
          <button type="button" class="manage-button" @click="openNewPost">
            {{ t('manage.new-post') }}
          </button>
          <button type="button" class="manage-link" @click="onSignOut">
            {{ t('manage.sign-out') }}
          </button>
        </div>
        <p v-if="signOutFailed" role="alert" class="type-subtitle mt-3">
          {{ t('manage.sign-out-failed') }}
        </p>

        <v-progress-circular
          v-if="loading"
          indeterminate
          class="mt-8"
          :aria-label="t('a11y.loading')"
        />

        <div v-else-if="failed" role="alert" class="type-subtitle mt-8">
          <p>{{ t('blog.load-error') }}</p>
          <button type="button" class="manage-link mt-3" @click="load">
            {{ t('blog.try-again') }}
          </button>
        </div>

        <!-- The roles keep it a table where the phone's styles lay it out as
             blocks, which would otherwise take them away. -->
        <table
          v-else-if="posts?.length"
          role="table"
          class="manage-table type-subtitle mt-8"
          :aria-label="t('blog.title')"
        >
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                {{ t('manage.col-title') }}
              </th>
              <th role="columnheader" scope="col">
                {{ t('manage.col-status') }}
              </th>
              <th role="columnheader" scope="col">
                {{ t('manage.col-updated') }}
              </th>
              <th role="columnheader" scope="col">
                {{ t('manage.col-published') }}
              </th>
              <th role="columnheader" scope="col">
                {{ t('manage.col-actions') }}
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            <tr v-for="post in posts" :key="post.id" role="row">
              <td role="cell" class="manage-table__title" :lang="post.lang">
                {{ post.title }}
              </td>
              <td role="cell">
                {{ t(`manage.${post.status}`) }}
              </td>
              <td role="cell" :data-label="t('manage.col-updated')">
                <time :datetime="post.updatedAt.toISOString()">
                  {{ postDate(post.updatedAt, locale) }}
                </time>
              </td>
              <td role="cell" :data-label="t('manage.col-published')">
                <time
                  v-if="post.publishedAt"
                  :datetime="post.publishedAt.toISOString()"
                >
                  {{ postDate(post.publishedAt, locale) }}
                </time>
                <template v-else>&ndash;</template>
              </td>
              <td role="cell">
                <div class="manage-actions">
                  <router-link
                    :to="{ name: 'blog-editor', params: { id: post.id } }"
                    class="manage-link"
                    :aria-label="`${t('manage.edit')}: ${post.title}`"
                  >
                    {{ t('manage.edit') }}
                  </router-link>
                  <router-link
                    v-if="post.status === 'published'"
                    :to="`/blog/${post.slug}`"
                    class="manage-link"
                    :aria-label="`${t('manage.view')}: ${post.title}`"
                  >
                    {{ t('manage.view') }}
                  </router-link>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <p v-else-if="posts" class="type-title font-weight-light mt-8">
          {{ t('blog.empty') }}
        </p>
      </template>
    </main>
  </div>
</template>

<style scoped>
.manage-page {
  width: 100%;
  min-height: 100vh;
  /* Room for the fixed controls at the bottom. */
  padding: 120px 24px;
}

.manage-column {
  max-width: 960px;
  margin-inline: auto;
}

.manage-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}

.manage-button {
  padding: 6px 16px;
  border: 1px solid currentColor;
  border-radius: 4px;
  cursor: pointer;
}

.manage-link {
  display: inline-block;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.manage-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

.manage-table th,
.manage-table td {
  padding: 12px 16px 12px 0;
  border-bottom: 1px solid #767676;
  vertical-align: top;
}

.manage-table__title {
  overflow-wrap: anywhere;
}

/* Five columns don't fit a phone: each post becomes a block of lines. */
@media only screen and (max-width: 700px) {
  .manage-table,
  .manage-table tbody,
  .manage-table tr,
  .manage-table td {
    display: block;
  }

  /* Kept for screen readers, as .visually-hidden does. */
  .manage-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .manage-table tr {
    padding: 16px 0;
    border-bottom: 1px solid #767676;
  }

  .manage-table td {
    padding: 0;
    border: 0;
  }

  .manage-table td[data-label]::before {
    content: attr(data-label) ': ';
  }

  .manage-table .manage-link {
    padding-block: 8px;
  }
}
</style>
