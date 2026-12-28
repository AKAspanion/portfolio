---
type: Data Model
title: Content model
description: The portfolio's content — project cards, experience, skills, nav items and social links as JSON per locale, project pages typed in src/projects.ts with Markdown articles, and blog posts in Firestore.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Content model

The home page's content is JSON committed under `src/assets/json/<locale>/`, typed by the interfaces in `src/content.ts` and bundled at build time. Editing it means editing these files (in both locales — [[domain/locale-parity]]). The project pages have their own, English-only content ([[features/project-pages]]). Blog posts are the only content in a database: Firestore documents in `posts`, typed by `Post` in `src/posts.ts`, read at runtime, with their images in Cloud Storage ([[features/blog]]). `firestore.rules` holds each field's limits and `firestore.indexes.json` the list queries' indexes.

## Entities

| Entity         | Interface                          | Where                               | Shown in                                  |
| -------------- | ---------------------------------- | ----------------------------------- | ----------------------------------------- |
| Project card   | `Project` (with `ProjectTag` tags) | `projects.json`, per locale         | Projects section                          |
| Project page   | `ProjectPage`                      | `projectPages` in `src/projects.ts` | `ProjectView`, the sitemap                |
| Article        | HTML from Markdown                 | `src/content/projects/<slug>.md`    | `ProjectView`                             |
| Job            | `Experience`                       | `experience.json`, per locale       | Experience section                        |
| Skill          | `Skill`                            | `skills.json`, per locale           | Skills section                            |
| Menu item      | `NavItem`                          | `nav.json`, per locale              | `NavMenu`                                 |
| Social profile | `SocialLink`                       | `social.json`, per locale           | Contact section, `SocialLinks`, `NavMenu` |

`content` in `src/content.ts` maps each `Locale` (`en`, `hi`, from `src/plugins/i18n.ts`) to a `Content` object holding the five JSON lists; `useContent()` returns the current locale's, falling back to English.

## Relations

- `Project.page`, when set, is the slug of a `ProjectPage`: the card then leads to that page instead of `Project.link`.
- `Project.img` is the basename of `public/images/<img>.webp` (the card) and `public/images/ss/<img>.webp` (the screenshot shown in the cursor tooltip).
- A `ProjectPage.slug` names its article file; its cover image is a path under `public/` with its real width and height.
- `Experience.img` is the basename of a company logo in `public/images/`.
- `Skill.icon` is the basename of `public/images/icons/<icon>.svg`; `Skill.top` gives the card a different accent colour in `HomeView.vue`.
- `ProjectTag.icon` is an MDI name listed in `projectIcons` in `src/icons.ts`, or a raw SVG path starting with `M`.
- `SocialLink.url`'s domain picks its icon and brand colour through `socialBrand()` in `src/icons.ts` — names are translated, so the URL is the key.
- A `NavItem` has `domId`, the `id` of a `<section>` in `HomeView.vue`, or `route`, the page it opens.

`CONTACT_EMAIL` in `src/content.ts` is not part of the JSON: it is the contact address used by the home page and the privacy policy ([[features/privacy-policy]]). The about section's text is a UI string (`about.body` in each `lang.json`).

`src/__tests__/content.spec.ts`, `src/__tests__/projects.spec.ts` and `src/__tests__/articles.spec.ts` check these references.

## History

- 2026-12-28: there was no database and every menu item scrolled to a section; now blog posts are Firestore documents and a menu item may open a page, because of the blog. See [Blog posts are managed in a Firebase-backed web manager](../decisions/blog-firebase-manager.md).
- 2026-12-23: was JSON content only; now project pages are typed in `src/projects.ts` with Markdown articles, and a card may lead to one, because AdSense rejected the site for low value content. See [Project pages](../features/project-pages.md).
- 2026-11-03: `CONTACT_EMAIL` added to `src/content.ts` as the contact address shared by the home page and the privacy policy.

## Sources

- `src/content.ts`
- `src/projects.ts`
- `src/icons.ts`
- `src/plugins/i18n.ts`
- `src/views/HomeView.vue`
- `src/assets/json/en/projects.json`
- `src/assets/json/en/experience.json`
- `src/assets/json/en/skills.json`
- `src/assets/json/en/nav.json`
- `src/assets/json/en/social.json`
- `src/assets/i18n/en/lang.json`
- `src/__tests__/content.spec.ts`
- `src/__tests__/projects.spec.ts`
- `src/__tests__/articles.spec.ts`
- `src/posts.ts`
- `firestore.rules`
- `firestore.indexes.json`
