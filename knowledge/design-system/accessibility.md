---
type: Convention
title: Accessibility
description: The accessibility rules the site follows — real links and buttons with labels, visible focus, inert backgrounds, reduced motion, decorative effects hidden — and the axe check that guards them.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Accessibility

## Rules

- **Real controls.** Clickable things are `<a>`, `<button>` or `router-link`, never a clickable `div`: see `MenuHamburger.vue`, `SpanionLogo.vue`, `HoverText.vue`.
- **Labels from i18n.** Icon-only controls get an `aria-label` from the `a11y.*` keys in `lang.json`, so they are translated too. Toggles carry `aria-expanded` and `aria-controls` (`MenuHamburger.vue`, `SocialLinks.vue`).
- **New tabs are announced.** Links opening a new tab say so, in a `.visually-hidden` span (`HoverText.vue`) or in the `aria-label` (`SocialLinks.vue`, `HomeView.vue`).
- **Hidden means inert.** Content that is covered or collapsed is `inert`: the page behind the open menu, the closed menu, the collapsed social links ([[features/navigation-menu]]).
- **Focus is visible and moved on purpose.** `:focus-visible` draws an outline (`src/styles/main.css`); sections are focusable (`tabindex="-1"`) and get focus when jumped to (`focusSection()` in `src/util/sections.ts`).
- **Decoration is hidden.** The animated cursor, progress rings and decorative images are `aria-hidden` or have empty `alt`.
- **Reduced motion.** With `prefers-reduced-motion: reduce`, CSS animations and transitions are cut to near zero (`main.css`) and wheel smoothing is not installed (`src/util/smoothScroll.ts`).
- **Language.** `<html lang>` follows the chosen locale (`src/main.ts`). A project article and its English facts are marked `lang="en"` (`src/views/ProjectView.vue`).
- **Without JavaScript** each prerendered page's text is in its HTML ([[decisions/prerendered-pages]]), and a blog post's too ([[apps/seo-function]]); the blog list's is not. The menu button still shows there ([[findings/menu-button-shows-without-javascript]]).
- **Scrolling boxes are reachable.** A long code block in an article scrolls sideways, so it gets `tabindex` for the keyboard (`ProjectView.vue`, `BlogPost.vue`).
- **A failed load is announced** with `role="alert"` and a button to try again (`ProjectView.vue` and the blog's screens).

## History

- 2026-12-28: every public page's text was in its HTML; now the blog list's isn't. See [Blog](../features/blog.md).
- 2026-12-23: the no-JavaScript fallback was a `<noscript>` message with profile links; now each page's text is in its HTML, because the pages are rendered at build time. See [Public pages are rendered to HTML at build time](../decisions/prerendered-pages.md).

## Sources

- `src/styles/main.css`
- `src/util/sections.ts`
- `src/util/smoothScroll.ts`
- `src/main.ts`
- `index.html`
- `src/App.vue`
- `src/views/NavMenu.vue`
- `src/views/HomeView.vue`
- `src/views/ProjectView.vue`
- `e2e/projects.spec.ts`
- `src/components/MenuHamburger.vue`
- `src/components/SpanionLogo.vue`
- `src/components/HoverText.vue`
- `src/components/SocialLinks.vue`
- `src/components/CursorAnimated.vue`
- `src/assets/i18n/en/lang.json`
- `e2e/site.spec.ts`
