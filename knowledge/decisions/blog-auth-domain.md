---
type: Decision
title: The blog signs in through the site's own domain
description: VITE_FIREBASE_AUTH_DOMAIN is spanion.in, with its auth handler as an OAuth redirect URI, because redirect sign-in fails in some browsers when the auth domain is another site.
status: draft
work_item: tmp-blog
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-28T04:07:38Z }
---

# The blog signs in through the site's own domain

## Context

The manager falls back to sign-in by redirect when a popup is blocked. Browsers that block third-party storage break that when the auth domain is the default `<project>.firebaseapp.com` ([Firebase's page about it](https://firebase.google.com/docs/auth/web/redirect-best-practices)).

## Decision

The owner sets `VITE_FIREBASE_AUTH_DOMAIN` to `spanion.in` and adds `https://spanion.in/__/auth/handler` to the OAuth client's authorised redirect URIs. `README.md` has the steps.

## Consequences

- One more step in the owner's setup ([[operations/environment]]).
- Not tried on the live site. `firebase.json` sends `X-Frame-Options: DENY` and `frame-ancestors 'none'` on every path; whether Hosting applies them to `/__/auth/iframe`, which sign-in frames from this domain, has not been checked. Check sign-in after the first deploy.

## Assumed

Ruled during the build without asking the developer.

## Sources

- `README.md`
- `firebase.json`
- `.env.example`
- `src/composables/useOwner.ts`
