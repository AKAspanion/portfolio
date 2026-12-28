---
type: Decision
title: Consent through Google, privacy policy linked from the footer
description: Ad consent is left to Google's own AdSense consent message; the privacy policy lives at /privacy in English and Hindi and is linked from the footer of the home and project pages.
status: draft
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# Consent through Google, privacy policy linked from the footer

## Context

AdSense's consent message, shown by Google to visitors in the EEA, the UK and Switzerland, needs a privacy policy URL. The policy was added for it and kept unlinked ([[decisions/consent-and-privacy-policy]]), so other visitors found it only through search. AdSense then rejected the site ([[requirements/project-pages]]). A site that shows ads and collects consent is expected to have an easy-to-find policy, and a reviewer looks for one.

## Decision

- Consent is handled by Google's consent message, configured in the AdSense dashboard. The site builds no consent banner or consent platform of its own, and `loadAds()` gets no consent step.
- The privacy policy is a page of the site at `/privacy`, in English and Hindi.
- The footer of the home page, of each project page and of the blog's list and post pages links to it (`src/components/SiteFooter.vue`). Search engines also find it in the sitemap.

## Consequences

- Whether consent is asked depends on the message being published in the AdSense dashboard, which the repository can't show.
- A visitor can now reach `/privacy` from a page that has already loaded the ad script: [[questions/ad-script-on-privacy]].
- The not-found page has no such link: [[findings/not-found-page-has-no-privacy-link]].

## History

- 2026-12-28: the footer with the link was on the home and project pages; now also on the blog's list and post pages. See [Blog](../features/blog.md).

## Assumed

The developer approved the spec, which says that approving it approves the link, on 2026-12-22. Their own words weren't available to record.

## Sources

- `src/components/SiteFooter.vue`
- `src/util/ads.ts`
- `build/prerender.ts`
- `docs/specs/2026-12-22-project-pages.md`
- `docs/specs/2026-11-03-privacy-policy.md`

Supersedes [Consent through Google, privacy policy at /privacy](consent-and-privacy-policy.md): The footer of the home and project pages now links the privacy policy, approved with the project pages spec, so a reviewer and every visitor can find it.
