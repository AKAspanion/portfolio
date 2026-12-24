import { watchEffect } from 'vue';
import { createWebHistory } from 'vue-router';

import { createPortfolio } from './app';
import i18n from './plugins/i18n';
import { loadArticle } from './projects';
import './styles/main.css';
import { setHead } from './util/head';
import { pageShown } from './util/pageSwap';
import { homeHead } from './util/seo';
import { installSmoothScroll } from './util/smoothScroll';

const { app, router } = createPortfolio(
  createWebHistory(import.meta.env.BASE_URL),
);

const root = document.querySelector('#app');

/** The page is in the document, whether the app put it there or the HTML did. */
function showPage() {
  // index.html hides the HTML under this class until the app replaces it.
  document.documentElement.classList.remove('js-loading');
  pageShown();
}

/**
 * A project page arrives with its article in the HTML. Fetching the article
 * before the app replaces that HTML keeps it from vanishing for a moment.
 */
async function preloadArticle() {
  const { name, params } = router.currentRoute.value;
  if (name === 'project') await loadArticle(String(params.slug));
}

/** Keeps the HTML the page came with; with none, mounts so it isn't blank. */
function keepHtml(error: unknown) {
  console.error(error);
  if (root?.hasChildNodes()) showPage();
  else start();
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
// Mounting without the view or its article would take away text the page
// already shows. A failed first navigation is also seen by router.onError.
void router
  .isReady()
  .then(() => preloadArticle().then(start, keepHtml), keepHtml);
