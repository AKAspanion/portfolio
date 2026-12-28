---
type: Feature
title: Privacy policy page
description: The privacy policy at /privacy in English and Hindi, linked from the footer of the home and project pages and listed in the sitemap; while shown it names itself as canonical and requests no ads.
status: draft
generated: { by: claude-code/claude-sonnet-5-5, at: 2026-11-03T04:47:01Z }
---

# Privacy policy page

## What it does

`/privacy` shows the site's privacy policy in the visitor's language (English or Hindi, [[features/theme-and-language]]). It says who runs the site and how to write to them, what the site itself stores in the browser, what Google AdSense, Google Fonts, Firebase Hosting, the blog's Firebase services and a post's YouTube video do with visitors' data, and how a visitor can control or ask about it. It exists so that Google's AdSense consent message has a policy URL to point to — [[decisions/privacy-policy-linked-from-footer]].

## Screens and routes

- Route `privacy` at `/privacy` in `src/router/index.ts`, lazy-loading `src/views/PrivacyPolicy.vue`. It is a real route, so it never reaches the 404 catch-all ([[features/not-found-and-redirects]]); a path below it, such as `/privacy/extra`, still does.
- The page is a themed `<main>` with the seven sections, then a link back to `/`.
- The text is under the `privacy` key of `src/assets/i18n/en/lang.json` and `src/assets/i18n/hi/lang.json`, so the locale parity test covers it ([[domain/locale-parity]]).

## Rules

- **Linked from the footer** of the home page, each project page and the blog's list and post pages (`SiteFooter.vue`); search engines also find it in the generated sitemap. The 404 page has no such link ([[findings/not-found-page-has-no-privacy-link]]).
- **Indexable, with its own head.** The build writes it to its own HTML file with the head from `privacyHead()` in `src/util/seo.ts`: canonical link `https://spanion.in/privacy` and no `robots` meta. In the app the view applies the same head with `setHead()`, again when the language changes, and restores the previous one when it leaves. The title is the translated `privacy.page-title`.
- **No ads requested.** The page never calls `loadAds()` ([[domain/ads-on-content-pages]]). If ads already loaded on another page, the script stays and the page is not reloaded; see [[questions/ad-script-on-privacy]].
- **Controls shown at once.** It sets `ui.loaded` on mount, so the logo and menu button appear without the home page's intro.
- **Contact email.** The address is `CONTACT_EMAIL` from `src/content.ts`, the same one the home page shows ([[data/model]]).
- **Last updated.** The date shown is the `UPDATED` constant in `PrivacyPolicy.vue`, formatted for the locale; it is edited by hand with every change to the text.
- **The blog's parts.** The policy says the only sign-in is the owner's; names the IndexedDB database Firebase may keep on blog pages (`firebase-heartbeat-database`); says ads show on the blog too; names Firestore, Cloud Storage and Cloud Functions under Hosting; and says a post with a video makes the reader's browser contact YouTube. The last was added at the owner's request.
- **Must match what the site does.** What the policy says about browser storage and third parties has to agree with [[security/data-protection]].

## Tests

`src/views/__tests__/PrivacyPolicy.spec.ts` and `src/__tests__/router.spec.ts` cover the route, heading, `mailto:` link, canonical link and title while shown and restored, no `robots` meta and no ads. `e2e/site.spec.ts` opens `/privacy` directly, checks the heading, canonical link, no ad request and no serious axe violations; `functions/src/__tests__/sitemap.spec.ts` covers the sitemap, which the function writes; `e2e/scroll.spec.ts` checks that the footer link opens it at its top ([[quality/testing]]).

## History

- 2026-12-28: covered browser storage, ads on the home and project pages, fonts and Hosting; now also the blog's ads, Firebase services, owner-only sign-in, IndexedDB database and YouTube videos, because the policy has to say what the site does. See [Personal blog](../requirements/blog.md).
- 2026-12-23: was unlinked from the site and set its own canonical link over a shared `index.html`; now the footer links it, it has its own built HTML and its head comes from `src/util/seo.ts`, because a site with ads is expected to have an easy-to-find policy. See [Consent through Google, privacy policy linked from the footer](../decisions/privacy-policy-linked-from-footer.md).
- 2026-11-03: added, with the consent decision it carries out.

## Sources

- `src/views/PrivacyPolicy.vue`
- `src/components/SiteFooter.vue`
- `src/router/index.ts`
- `src/util/seo.ts`
- `src/util/head.ts`
- `src/content.ts`
- `src/assets/i18n/en/lang.json`
- `src/assets/i18n/hi/lang.json`
- `build/prerender.ts`
- `src/views/__tests__/PrivacyPolicy.spec.ts`
- `src/__tests__/router.spec.ts`
- `e2e/site.spec.ts`
- `e2e/scroll.spec.ts`
- `docs/specs/2026-11-03-privacy-policy.md`
- `functions/src/sitemap.ts`
- `functions/src/__tests__/sitemap.spec.ts`
- `docs/specs/2026-11-03-blog.md`
