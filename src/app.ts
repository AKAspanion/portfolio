// Builds the app, for the browser (main.ts) and for the build that renders each
// page to HTML. Nothing here or in what it imports may touch the browser.
import { createPinia, type Pinia } from 'pinia';
import { createApp, type App } from 'vue';
import type { Router, RouterHistory } from 'vue-router';

import AppRoot from './App.vue';
import i18n from './plugins/i18n';
import makeVuetify from './plugins/vuetify';
import { makeRouter } from './router';

export interface Portfolio {
  app: App;
  router: Router;
  pinia: Pinia;
}

/** A new app, router and store; the translations are shared. */
export function createPortfolio(history: RouterHistory): Portfolio {
  const app = createApp(AppRoot);
  const pinia = createPinia();
  const router = makeRouter(history);

  app.use(pinia);
  app.use(router);
  app.use(makeVuetify());
  app.use(i18n);

  return { app, router, pinia };
}
