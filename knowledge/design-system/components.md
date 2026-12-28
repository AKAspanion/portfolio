---
type: Component Inventory
title: Components
description: The site's own components and composables — the fixed page chrome, the animated cursor, the footer, and the hover and reveal effects — and where each is used.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Components

## Components

Layout primitives, buttons, icons and progress rings come from Vuetify (auto-imported by `vite-plugin-vuetify`). The site's own:

| Component                           | What it is                                                                                                                  | Used in                                                           |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `src/components/SpanionLogo.vue`    | Logo at the top left; links to `/`, or scrolls to the top when already there                                                | `App.vue`                                                         |
| `src/components/MenuHamburger.vue`  | The menu button ([[features/navigation-menu]])                                                                              | `App.vue`                                                         |
| `src/components/ScrollProgress.vue` | Ring showing how far down the page is; click scrolls down a little or back to the top. Also writes `scrollPos` to the store | `App.vue`                                                         |
| `src/components/SocialLinks.vue`    | Bottom-left button that fans out the social profile links; hidden on phones                                                 | `App.vue`                                                         |
| `src/components/CursorAnimated.vue` | A ring that follows the mouse, growing on hover and showing a text or image tooltip; only with a fine pointer at `smAndUp`  | `App.vue`                                                         |
| `src/components/SiteFooter.vue`     | The copyright line and the privacy policy link                                                                              | `HomeView.vue`, `ProjectView.vue`, `BlogList.vue`, `BlogPost.vue` |
| `src/components/PostCard.vue`       | A post in the blog list; the whole card is one link, with its tags clickable above it                                       | `BlogList.vue`                                                    |
| `src/components/PostEditor.vue`     | The TipTap editor and its toolbar (one tab stop, arrow keys within), with the link, image and video prompts                 | `BlogEditor.vue`                                                  |
| `src/components/SignInPanel.vue`    | The manager's sign-in screen, with why it shows                                                                             | `BlogManage.vue`, `BlogEditor.vue`                                |
| `src/components/HoverText.vue`      | Text or link with a directional underline, magnetic nudge and cursor tooltip; marks external links as opening a new tab     | `HomeView.vue`, `NavMenu.vue`, `ProjectView.vue`                  |
| `src/components/MaskText.vue`       | Reveals its text with a wipe when it first scrolls into view; re-covers it while the menu is open                           | `HomeView.vue`                                                    |
| `src/components/SkewOnHover.vue`    | Tilts its content in 3D towards the pointer                                                                                 | `HomeView.vue`                                                    |

The cursor sits in a layer clipped to the page: it stays where the mouse last was, and unclipped it kept a shorter page scrolling as far as the longer one before it.

The "view" links on the project cards use `HoverText` with `noSweep`: the bar that sweeps over other hover text hid the word "view".

In the HTML the build renders, `MaskText` shows its text and the cursor, progress ring and social links are left out ([[decisions/prerendered-pages]]).

Composables:

- `useOwner()` (`src/composables/useOwner.ts`) — the blog owner's sign-in state ([[features/blog]]).
- `useCursor()` (`src/composables/useCursor.ts`) — sets the cursor tooltip in the store, except on phones.
- `useMagnet()` (`src/composables/useMagnet.ts`) — `iconHover` and `textHover`, moving an element towards the pointer, except on phones.

Shared state for all of these is `useUiStore` in `src/stores/ui.ts`. Accessibility rules they follow are in [[design-system/accessibility]].

## History

- 2026-12-28: added `PostCard`, `PostEditor`, `SignInPanel` and `useOwner`, for the blog. See [Blog](../features/blog.md).
- 2026-12-27: was the sweep on every `HoverText`; now the "view" links have none, because it covered their text.
- 2026-12-23: the cursor was unclipped and there was no footer component; now the cursor layer is clipped to the page and `SiteFooter` is shared, because project pages brought navigation between pages of different heights. See [Project pages](../features/project-pages.md).

## Sources

- `src/components/SpanionLogo.vue`
- `src/components/MenuHamburger.vue`
- `src/components/ScrollProgress.vue`
- `src/components/SocialLinks.vue`
- `src/components/CursorAnimated.vue`
- `src/components/SiteFooter.vue`
- `src/components/HoverText.vue`
- `src/components/MaskText.vue`
- `src/components/SkewOnHover.vue`
- `src/composables/useCursor.ts`
- `src/composables/useMagnet.ts`
- `src/stores/ui.ts`
- `src/views/ProjectView.vue`
- `src/App.vue`
- `src/components/PostCard.vue`
- `src/components/PostEditor.vue`
- `src/components/SignInPanel.vue`
- `src/composables/useOwner.ts`
