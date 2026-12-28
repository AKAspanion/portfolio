---
type: Technical Debt
title: Technical debt
description: Known rough edges worth fixing — colours scattered through templates, a service-worker tombstone to keep, a hard-coded email, and inconsistent style scoping.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Technical debt

## Items

- **Colours aren't tokens.** The light and dark greys are repeated as hex values in inline `:style` bindings and scoped CSS across views and components, rather than defined once in the Vuetify themes in `src/plugins/vuetify.ts`. A palette change means editing each place listed in [[design-system/tokens]].
- **Service-worker tombstone.** `public/sw.js` exists only to remove an old caching service worker from returning visitors; its comment says to keep it at that URL until they have cycled out. Nothing records when that will be. It can be deleted then.
- **Contact email in code.** `CONTACT_EMAIL` in `src/content.ts` is part of the home page's content but not in the content JSON ([[data/model]]); it is a single export used by the home page and the privacy policy, but `SECURITY.md` repeats the same address. The blog owner's address is written again in `OWNER_EMAIL` (`src/composables/useOwner.ts`), `firestore.rules` and `storage.rules`; changing the owner means changing all three.
- **Duplicated metadata.** The social profile URLs exist in `social.json` (both locales), again in `homeHead()` in `src/util/seo.ts`, and again in the JSON-LD of `index.html`, which the build overwrites ([[findings/index-html-head-is-overwritten]]).
- **Global component styles.** Five components still use a global `<style>` block, against [[decisions/scoped-component-styles]]; each is listed there.
- **Misleading field name.** `CursorState.link` in `src/stores/ui.ts` holds an image URL, not a link (its doc comment says so); `HoverText` has the same `link` prop beside a real `href`.

## History

- 2026-12-28: added the owner's address repeated for the blog. See [The blog owner is identified by a verified Google email](../decisions/blog-owner-identity.md).
- 2026-12-23: the profile URLs were repeated in `index.html`'s JSON-LD and `<noscript>` block; now the `<noscript>` block is gone and `src/util/seo.ts` repeats them, because page heads moved there. See [Public pages are rendered to HTML at build time](../decisions/prerendered-pages.md).
- 2026-11-03: the contact email became a single `CONTACT_EMAIL` export in `src/content.ts`; it was `EMAIL` in `HomeView.vue`. See [Privacy policy page](../features/privacy-policy.md).

## Sources

- `src/plugins/vuetify.ts`
- `public/sw.js`
- `src/content.ts`
- `SECURITY.md`
- `src/composables/useOwner.ts`
- `firestore.rules`
- `storage.rules`
- `index.html`
- `src/util/seo.ts`
- `src/assets/json/en/social.json`
- `src/stores/ui.ts`
- `src/components/HoverText.vue`
