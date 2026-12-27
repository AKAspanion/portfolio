import {
  createRouter,
  START_LOCATION,
  type RouteRecordRaw,
  type Router,
  type RouterHistory,
  type RouterScrollBehavior,
} from 'vue-router';

import { projectPages } from '@/projects';
import { adsLoaded } from '@/util/ads';
import { setRestoringScroll, whenPageShown } from '@/util/pageSwap';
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
    path: '/blog',
    name: 'blog',
    component: () => import('@/views/BlogList.vue'),
  },
  // `manage` is a reserved slug, so no post can have this address.
  {
    path: '/blog/manage',
    name: 'blog-manage',
    component: () => import('@/views/BlogManage.vue'),
  },
  {
    path: '/blog/manage/:id',
    name: 'blog-editor',
    component: () => import('@/views/BlogEditor.vue'),
  },
  {
    path: '/blog/:slug',
    name: 'blog-post',
    component: () => import('@/views/BlogPost.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFound.vue'),
  },
];

/** The screens that must not carry ads, by route name. */
export const adFreeRoutes: readonly string[] = [
  'not-found',
  'blog-manage',
  'blog-editor',
];

const RELOAD_KEY = 'chunk-reload';

// Both guards reload the page, so only the browser needs them (see makeRouter).
function addReloadGuards(router: Router): void {
  // The AdSense script can't be removed from a page once loaded. If the
  // visitor goes from a page with ads to a screen that must have none, such as
  // the 404, load that screen fresh.
  router.afterEach((to, from, failure) => {
    if (
      !failure &&
      adFreeRoutes.includes(String(to.name)) &&
      from.name &&
      adsLoaded()
    ) {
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
    // The visitor chose the path, and "//host/..." alone would leave the site.
    window.location.assign(window.location.origin + to.fullPath);
  });
}

// Where the reader is left after a navigation. The browser's own restoring is
// off once the router has one of these, so a reload is handled here too.
const scrollBehavior: RouterScrollBehavior = async (to, from, saved) => {
  setRestoringScroll(!!saved);
  if (saved) {
    // A shorter page than the one being left can't hold the position.
    await whenPageShown({ whole: true });
    return saved;
  }
  // A first load stays where the browser put it, and a move within a page,
  // such as the logo's scroll back to the top, is left to the page.
  // The blog's tag filter is a page of its own, though only the query changes.
  const filtered = to.name === 'blog' && to.query.tag !== from.query.tag;
  if (from === START_LOCATION || (to.path === from.path && !filtered))
    return false;
  // Not before the old page has slid away, or it would jump as it goes. The
  // home page scrolls on to its section itself.
  await whenPageShown();
  return { left: 0, top: 0 };
};

/**
 * The router saves the position for a reload on `pagehide`, too late for
 * Chromium to keep it, so save it on `beforeunload` as well.
 */
function keepScrollForReload(): void {
  window.addEventListener('beforeunload', () => {
    if (!window.history.state) return;
    window.history.replaceState(
      {
        ...window.history.state,
        scroll: { left: window.scrollX, top: window.scrollY },
      },
      '',
    );
  });
}

export function makeRouter(history: RouterHistory): Router {
  const router = createRouter({ history, routes, scrollBehavior });
  if (!import.meta.env.SSR) {
    addReloadGuards(router);
    keepScrollForReload();
  }
  return router;
}
