---
type: Business Rule
title: Ads only on screens with content
description: AdSense loads on the home page, on project pages and on blog pages that show posts, only after their content has rendered — never on the intro, a 404, a redirect, an empty blog list or the blog manager.
status: draft
work_item: tmp-blog
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-03T04:59:03Z }
---

# Ads only on screens with content

## Rule

The AdSense script may be on a page only when that page shows real publisher content. Concretely:

- It is not in `index.html`; it is added at runtime, once.
- It is requested on the home page, after the intro, once the content sections have rendered.
- It is requested on a project page once its article has rendered, and not while it loads or when it fails ([[features/project-pages]]).
- It is requested on a published blog post once its body has rendered, and on the blog list once it shows at least one post.
- The privacy policy page never requests it; if ads already loaded on another page, the script stays and the page is not reloaded ([[features/privacy-policy]]). Whether that is acceptable now that the footer links there is open: [[questions/ad-script-on-privacy]].
- The 404 page, the blog manager, and a blog screen with no post on it (an empty list, a missing post, a first load that failed, a blog that isn't configured) never carry it. A loaded AdSense script can't be removed (comment in `src/router/index.ts`), so reaching one of those after ads have loaded does a full reload, and the screen starts clean. A failed Load more, with posts on screen, doesn't reload.
- Builds without `VITE_ADSENSE_CLIENT`, and development builds, load no ads at all.

The reason is in commit `60a055c`, "Fix AdSense 'ads on screens without publisher content' violation", which fixed that violation by keeping ads off the splash, 404 and stub pages. Blog posts are publisher content, so they carry ads; the manager is a private tool, so it never does.

Visitor consent is asked by Google's own consent message, not by the site, so this rule has no consent step: [[decisions/privacy-policy-linked-from-footer]].

## Where it is enforced

- `createAdsLoader()` in `src/util/ads.ts` adds the script at most once, and only when a client id is set and the build is production (`import.meta.env.PROD`).
- `HomeView.vue` calls `loadAds()` in the intro timer, after `nextTick()`.
- `ProjectView.vue` calls `loadAds()` once the current project's article is on screen.
- `router.afterEach` in `src/router/index.ts` reloads on arriving at a route in `adFreeRoutes` from another route when `adsLoaded()` is true.
- `BlogList.vue` and `BlogPost.vue` call `loadAds()` once a post is on screen, and `reloadIfAdsLoaded()` (`src/util/ads.ts`) when a screen turns out to have none.
- `build/adsense.ts` emits the verification meta tag, `ads.txt` and `app-ads.txt` only when the client id is set.

How AdSense is configured is in [[integrations/google-adsense]]. The blog's screens are specified in `docs/specs/2026-11-03-blog.md`.

## History

- 2026-12-28: the screens without ads were the 404, an empty list and the manager; now also a missing post, a failed first load and an unconfigured blog, because ads belong only on screens with content.
- 2026-12-23: ads were on the home page and blog pages; now also on a project page once its article has rendered, because a project page is publisher content. See [Project pages](../features/project-pages.md).
- 2026-11-04: said the build emits the meta tag and `ads.txt`; now it also emits `app-ads.txt`, because AdMob verifies the Android weather app against it. See [Google AdSense](../integrations/google-adsense.md).
- 2026-11-03: said visitor consent was an open question; now Google's consent message handles it and the privacy page requests no ads, because master answered `questions/ad-consent`. See [Consent through Google](../decisions/consent-and-privacy-policy.md).

## Sources

- `src/util/ads.ts`
- `src/views/HomeView.vue`
- `src/views/ProjectView.vue`
- `src/router/index.ts`
- `build/adsense.ts`
- `src/util/__tests__/ads.spec.ts`
- `src/views/__tests__/HomeView.spec.ts`
- `src/views/__tests__/ProjectView.spec.ts`
- `e2e/site.spec.ts`
- `e2e/projects.spec.ts`
- `docs/specs/2026-11-03-blog.md`
- `src/views/BlogList.vue`
- `src/views/BlogPost.vue`

Supersedes [Ads only on screens with content](ads-only-with-content.md): Blog posts and a non-empty blog list now carry ads too; the blog manager never does.
