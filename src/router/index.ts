import {
  createRouter,
  type RouteRecordRaw,
  type Router,
  type RouterHistory,
} from 'vue-router';

import { projectPages } from '@/projects';
import { adsLoaded } from '@/util/ads';
import HomeView from '@/views/HomeView.vue';

// Addresses from older versions of the site redirect to the page that replaced
// them, so they never render an empty or under-construction screen.
export const legacyPaths: Record<string, string> = {
  '/home': '/',
  '/about': '/',
  '/experience': '/',
  '/projects': '/',
  '/contact': '/',
  '/exp': '/',
  '/projects/ui-nuemorphism': '/projects/ui-neumorphism',
  '/projects/flash-cards': '/projects/flashcards',
  '/projects/lens-n-light': '/',
  '/projects/notes-app': '/',
  '/projects/feature-phone': '/',
  '/projects/video-chat-room': '/',
  '/projects/snake-game': '/',
  '/projects/dog-training-startup': '/',
};

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomeView },
  ...Object.entries(legacyPaths).map(([path, redirect]) => ({
    path,
    redirect,
  })),
  // Matches only the projects that have a page, in exactly their spelling, so
  // every other address falls through to the 404.
  {
    path: `/projects/:slug(${projectPages.map((page) => page.slug).join('|')})`,
    name: 'project',
    component: () => import('@/views/ProjectView.vue'),
    sensitive: true,
  },
  {
    path: '/privacy',
    name: 'privacy',
    component: () => import('@/views/PrivacyPolicy.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFound.vue'),
  },
];

const RELOAD_KEY = 'chunk-reload';

// Both guards reload the page, so only the browser needs them.
function addReloadGuards(router: Router): void {
  // The AdSense script can't be removed from a page once loaded. If the
  // visitor goes back from the home page to a 404, load that page fresh so it
  // carries no ads.
  router.afterEach((to, from, failure) => {
    if (!failure && to.name === 'not-found' && from.name && adsLoaded()) {
      window.location.reload();
    }
  });

  // After a deploy, an open tab may ask for code chunks that no longer exist.
  // Reload once to pick up the new version.
  router.onError((error: unknown, to) => {
    const message = error instanceof Error ? error.message : String(error);
    if (
      !/dynamically imported module|Importing a module script failed/i.test(
        message,
      )
    )
      return;
    try {
      if (sessionStorage.getItem(RELOAD_KEY) === to.fullPath) return;
      sessionStorage.setItem(RELOAD_KEY, to.fullPath);
    } catch {
      return;
    }
    window.location.assign(to.fullPath);
  });
}

export function makeRouter(history: RouterHistory): Router {
  const router = createRouter({ history, routes });
  if (!import.meta.env.SSR) addReloadGuards(router);
  return router;
}
