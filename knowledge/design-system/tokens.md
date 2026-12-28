---
type: Design Tokens
title: Design tokens
description: The type scale and fonts in src/styles/main.css, and the light/dark greys that are written directly into components rather than kept as theme tokens.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Design tokens

## Colours

There is no colour token file. The palette is a set of Material greys per theme, written as hex values where they are used:

- Page and section backgrounds: `.v-theme--light` / `.v-theme--dark` rules in `src/styles/main.css` and the scoped styles of `src/views/HomeView.vue`.
- Foreground and control colours: inline `:style` bindings that pick a value from `theme.current.value.dark`, in `HomeView.vue`, `ProjectView.vue`, `PrivacyPolicy.vue`, `NotFound.vue`, `NavMenu.vue`, `MenuHamburger.vue`, `SpanionLogo.vue`, `ScrollProgress.vue`, `SocialLinks.vue` and the blog's views and `PostEditor.vue`.
- The blog's error colour (`--error`) and code highlighting colours (`--code-*`), one set per theme, set in its views.
- The phone top bar's fallback colours in `src/App.vue`.
- Brand colours of social profiles in `socialBrands` in `src/icons.ts`, and of project tags in `projects.json`.

Vuetify's own `light` and `dark` themes are used unchanged (`src/plugins/vuetify.ts`). Changing a colour means finding each place; see [[risks/debt]].

## Spacing and radius

Spacing uses Vuetify's utility classes (`pa-*`, `pt-*`, `my-*`). Page padding is `.home-padding` and the content width `.fixed-wrapper`, both in `src/styles/main.css`. There is no radius scale: the theme and language toggles in `NavMenu.vue` set `rounded="0"`, and the cursor ring in `CursorAnimated.vue` is a circle.

## Typography

- Fonts: Rubik for body text (`#app` in `main.css`) and Roboto for headings and the type scale, both loaded from Google Fonts in `index.html`.
- Type scale: the `.type-display-3` … `.type-overline` classes in `src/styles/main.css`. Its comment says they carry over the Vuetify 2 (Material Design 2) scale the design was built on; weights come from Vuetify's `font-weight-*` utilities.

## History

- 2026-12-28: added the blog's views and its error and code colours. See [Blog](../features/blog.md).

## Sources

- `src/views/BlogPost.vue`
- `src/views/BlogEditor.vue`
- `src/views/BlogList.vue`
- `src/views/BlogManage.vue`
- `src/components/PostEditor.vue`
- `src/styles/main.css`
- `src/plugins/vuetify.ts`
- `src/icons.ts`
- `src/App.vue`
- `src/views/HomeView.vue`
- `src/views/ProjectView.vue`
- `src/views/PrivacyPolicy.vue`
- `src/views/NotFound.vue`
- `src/views/NavMenu.vue`
- `src/components/MenuHamburger.vue`
- `src/components/SpanionLogo.vue`
- `src/components/ScrollProgress.vue`
- `src/components/SocialLinks.vue`
- `src/components/CursorAnimated.vue`
- `index.html`
