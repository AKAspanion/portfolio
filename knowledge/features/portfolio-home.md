---
type: Feature
title: Portfolio home page
description: The home page — an intro, then about, projects, skills, experience and contact sections and a footer — with the intro delay, deep links by hash, project cards and hover previews.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Portfolio home page

## What it does

A visitor lands on `/` and scrolls through six sections, each a `<section>` with an `id` in `src/views/HomeView.vue`:

1. `home` — a large greeting with his name; hovering the name shows his photo in the cursor tooltip.
2. `about` — a short text on who he is, where he works and what he builds, from `about.body` in each `lang.json`. Its facts come only from `experience.json`, the skills list and the repositories.
3. `projects` — a grid of project cards from `projects.json`: image, name, technology tags, and a "view" link that previews its screenshot on hover. Each card leads to its project's page in the same tab ([[features/project-pages]]), which links the live version and the source. A card without a `page` would open its `link` instead.
4. `skills` — a grid of technology icons from `skills.json`.
5. `experience` — job cards from `experience.json`, each company name linking to the company and previewing its logo.
6. `contact` — a `mailto:` link and the social profiles from `social.json`.

It ends with `SiteFooter`: the copyright line and a link to the privacy policy.

The content comes from [[data/model]] in the visitor's language ([[features/theme-and-language]]). Text reveals with a wipe as each heading scrolls into view (`MaskText`), project cards tilt towards the pointer (`SkewOnHover`), and a custom cursor follows the mouse on desktop — see [[design-system/components]].

## Screens and routes

- `GET /` → `HomeView` (route `home` in `src/router/index.ts`).
- `/#<section>` scrolls to and focuses that section once the intro ends.

## Rules

- **Intro first.** The fixed controls (logo, menu button, scroll progress, social links) stay off-screen until `INTRO_MS` in `HomeView.vue` has passed; then `ui.loaded` becomes true and they slide in (`App.vue`). While `loaded` is false the app root has `disable-cursor`, which turns off pointer events.
- **In the served HTML.** The build renders the page with every section's text showing, so it can be read without JavaScript ([[decisions/prerendered-pages]]).
- **Ads after content.** The AdSense script is requested at the end of the intro, after the next render — [[domain/ads-on-content-pages]].
- **Coming back keeps the place.** On Back, Forward or reload the router restores the scroll position, and the page doesn't jump to the address's section instead. A new visit to `/#<section>` goes to the section.
- **Hash links are looked up by id.** `findSection()` in `src/util/sections.ts` decodes the hash and uses `getElementById`, so a hash that isn't a valid CSS selector (such as `#1`) can't throw; the section then gets focus without a second scroll (`focusSection()`).
- **Phones.** Below Vuetify's `xs` breakpoint the cursor effects are off (`useCursor`, `useMagnet`), the social-links widget is hidden, and the top bar takes the background colour of the section under it (`App.vue`).
- **External links** follow the new-tab rule in [[design-system/accessibility]].
- The contact email is `CONTACT_EMAIL` in `src/content.ts`.

## History

- 2026-12-27: was six cards leading to project pages and eight opening the live project; now all fourteen lead to a page. See [Project pages with real content](../requirements/project-pages.md).
- 2026-12-23: had five sections, every card opened its live project and Back or reload jumped to the address's section; now it has an about section, six cards lead to project pages, the footer links the privacy policy and a returning reader keeps their place, because AdSense rejected the site for low value content. See [Project pages with real content](../requirements/project-pages.md).

## Sources

- `src/views/HomeView.vue`
- `src/components/SiteFooter.vue`
- `src/App.vue`
- `src/router/index.ts`
- `src/util/pageSwap.ts`
- `src/util/sections.ts`
- `src/util/ads.ts`
- `src/content.ts`
- `src/assets/i18n/en/lang.json`
- `src/composables/useCursor.ts`
- `src/composables/useMagnet.ts`
- `src/components/HoverText.vue`
- `src/components/MaskText.vue`
- `src/components/SkewOnHover.vue`
- `src/stores/ui.ts`
- `src/views/__tests__/HomeView.spec.ts`
- `e2e/site.spec.ts`
- `e2e/scroll.spec.ts`
