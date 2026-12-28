---
type: Open Question
title: May the ad script stay loaded on the privacy policy?
description: A visitor who reaches /privacy from a page with ads keeps Google's ad script on the page, now that the footer links there; is that acceptable to AdSense and to the owner?
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# May the ad script stay loaded on the privacy policy?

## Question

`/privacy` never requests ads, but a loaded AdSense script can't be removed, and only screens that must be ad-free reload to get rid of it (`adFreeRoutes` in `src/router/index.ts`, and the blog's screens without a post). That was decided while nothing linked to the policy. The footer now links to it from the home, project and blog pages, so arriving with the script loaded is a common route. May Google's ad script stay loaded on `/privacy` then, or should arriving there reload the page, as arriving at the not-found page does?

## Why it matters

The work exists because AdSense rejected the site, in part for ads on screens without publisher content. The answer changes [[domain/ads-on-content-pages]] and [[features/privacy-policy]].

## Status

Open

## Sources

- `src/router/index.ts`
- `src/util/ads.ts`
- `src/components/SiteFooter.vue`
