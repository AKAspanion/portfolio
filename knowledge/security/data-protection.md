---
type: Security
title: Data protection
description: Visitors have no accounts and the one sign-in is the blog owner's; who the rules let read and write, what is stored in the browser, the security headers, and how HTML and URL input are handled.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Data protection

## Sensitive data

- Visitors have no accounts and there are no forms for them. The site sends nothing about a visitor to an endpoint of its own; the blog's function ([[apps/seo-function]]) logs only its own failures' codes.
- The one sign-in is the blog manager's, for the owner's Google account ([[decisions/blog-owner-identity]]). On blog pages Firebase may keep an IndexedDB database in a visitor's browser, `firebase-heartbeat-database`, and a post with a video makes the browser contact YouTube (`youtube-nocookie.com` embeds).
- The site's own code stores only two preferences in localStorage (`dark`, `lang`) and one sessionStorage key (`chunk-reload`) — see [[features/theme-and-language]] and [[features/not-found-and-redirects]]. The router also keeps the scroll position in the tab's history entry, so a reload returns to it.
- Third parties the browser contacts: Google Fonts (`index.html`) and, on the home, project and blog pages, Google AdSense ([[integrations/google-adsense]]). Once AdSense loads, it sets Google's own cookies; the site has no consent banner of its own, because consent is left to Google's consent message — see [[decisions/privacy-policy-linked-from-footer]].
- The site's privacy policy is at `/privacy` ([[features/privacy-policy]]); what it says about storage and third parties has to match this page.
- Ankit's own contact email is `CONTACT_EMAIL` in `src/content.ts` (shown on the home page and in the privacy policy) and is repeated in `SECURITY.md`, and his social profiles in `social.json` and `homeHead()`'s JSON-LD — public by intent.
- The build settings, `VITE_ADSENSE_CLIENT` and the `VITE_FIREBASE_*` web config, are public, not secrets ([[operations/environment]]). The deploy credential is a GitHub Actions secret ([[quality/ci]]).

## Protections

- **The write boundary** is `firestore.rules` and `storage.rules`. Anyone may read a published post; drafts and every write are the owner's, with each field checked. A query that could return a draft is refused. Images follow [[decisions/blog-image-access]]. The owner check in `src/composables/useOwner.ts` mirrors the rules for the screens and is not the boundary.
- **The function reads with admin rights**, which bypass the rules, so it filters on published posts itself.

- **Response headers.** `firebase.json` sends, on every path: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and a `Content-Security-Policy`. The CSP sets `base-uri`, `object-src`, `frame-ancestors`, `form-action` and `upgrade-insecure-requests`; it has no `script-src`, `style-src` or `connect-src`, so it does not limit where scripts load from.
- **Outbound links** that open a new tab use `rel="noopener noreferrer"` (`HoverText.vue`, `SocialLinks.vue`, `HomeView.vue`, and links in articles, set by `build/markdown.ts`).
- **HTML shown with `v-html`.** A project article is the repository's own Markdown, converted at build time with raw HTML off (`build/markdown.ts`). A blog post's body is rebuilt by `renderPost()` from an allowlist of elements, attributes and link protocols, with every value escaped ([[decisions/blog-editor-json]]). The function escapes what it writes into a page, and writes JSON so that no value can close its script element.
- **Page heads** written into HTML escape every value, and JSON-LD holds no `<` (`headHtml()` in `src/util/seo.ts`).
- **URL input.** The location hash is decoded defensively and looked up with `getElementById`, never passed to a selector API (`src/util/sections.ts`). A project slug is only matched against the known list, a blog slug or tag is only a value in a query, a post id from the manager's address is checked before it makes a path, and the reload after a stale chunk stays on the site's origin (`src/router/index.ts`).
- **AdSense id** is checked against a pattern at build time before it is written into the page (`CLIENT_PATTERN` in `build/adsense.ts`).
- **Dependencies and code** are scanned by `pnpm audit --prod` in CI, CodeQL and Dependabot ([[quality/ci]]). Vulnerabilities are reported privately, as `SECURITY.md` says.

## History

- 2026-12-28: the site had no sign-in, server or database; now the blog has all three, with the rules as the write boundary. See [Blog posts are managed in a Firebase-backed web manager](../decisions/blog-firebase-manager.md). No security review ran on the branch that added them.
- 2026-12-23: the site rendered no HTML from Markdown and ads ran on the home page only; now project articles are shown with `v-html` from the repository's own files and ads also run on project pages, because of the project pages. See [Project pages](../features/project-pages.md).
- 2026-11-03: the privacy policy now exists at `/privacy`, and the contact email moved from `HomeView.vue` to `CONTACT_EMAIL` in `src/content.ts`. See [Privacy policy page](../features/privacy-policy.md).

## Sources

- `firebase.json`
- `index.html`
- `SECURITY.md`
- `src/util/preferences.ts`
- `src/util/sections.ts`
- `src/util/seo.ts`
- `src/router/index.ts`
- `src/components/HoverText.vue`
- `src/components/SocialLinks.vue`
- `src/views/HomeView.vue`
- `src/views/ProjectView.vue`
- `src/content.ts`
- `build/adsense.ts`
- `build/markdown.ts`
- `.github/workflows/ci.yml`
- `firestore.rules`
- `storage.rules`
- `src/composables/useOwner.ts`
- `src/util/renderPost.ts`
- `src/util/postsManager.ts`
- `functions/src/index.ts`
- `functions/src/escape.ts`
