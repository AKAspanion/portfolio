import { watchEffect } from 'vue';
import { createWebHistory } from 'vue-router';

import { createPortfolio } from './app';
import i18n from './plugins/i18n';
import './styles/main.css';
import { installSmoothScroll } from './util/smoothScroll';

const { app, router } = createPortfolio(
  createWebHistory(import.meta.env.BASE_URL),
);

watchEffect(() => {
  document.documentElement.lang = i18n.global.locale.value;
});

installSmoothScroll();

// Mount once the first route is resolved, so the page transition only plays
// on later navigations and not on first load.
// A failed first navigation is handled by router.onError; mount regardless so
// the page never stays blank.
void router
  .isReady()
  .catch((error: unknown) => console.error(error))
  .finally(() => app.mount('#app'));
