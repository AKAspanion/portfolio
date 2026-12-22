import { watchEffect } from 'vue';
import { createWebHistory } from 'vue-router';

import { createPortfolio } from './app';
import i18n from './plugins/i18n';
import { loadArticle } from './projects';
import './styles/main.css';
import { setHead } from './util/head';
import { homeHead } from './util/seo';
import { installSmoothScroll } from './util/smoothScroll';

const { app, router } = createPortfolio(
  createWebHistory(import.meta.env.BASE_URL),
);

const root = document.querySelector('#app');
// index.html hides the page's HTML under this class until the app replaces it.
const showPage = () => document.documentElement.classList.remove('js-loading');

/**
 * A project page arrives with its article in the HTML. Fetching the article
 * before the app replaces that HTML keeps it from vanishing for a moment. If
 * this fails, the page tries again and says so.
 */
async function preloadArticle() {
  const { name, params } = router.currentRoute.value;
  if (name === 'project') {
    await loadArticle(String(params.slug)).catch(() => undefined);
  }
}

function start() {
  // Each file holds its own page's head. The home page's is the one a view puts
  // back when it leaves, so it goes in first.
  setHead(homeHead());
  watchEffect(() => {
    document.documentElement.lang = i18n.global.locale.value;
  });
  app.mount('#app');
  showPage();
}

installSmoothScroll();

// Mount once the first route is resolved, so the page transition only plays
// on later navigations and not on first load.
// A failed first navigation is handled by router.onError. Mounting would empty
// the page, so keep the HTML it came with; with none, mount so it isn't blank.
void router.isReady().then(
  async () => {
    await preloadArticle();
    start();
  },
  (error: unknown) => {
    console.error(error);
    if (root?.hasChildNodes()) showPage();
    else start();
  },
);
