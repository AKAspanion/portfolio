# Questions about the project pages

The six articles in `src/content/projects/` say only what each repository's code, history and documents show. The questions below are what they can't say. Each has the sentence it would add, or the one it would change. If you leave one unanswered, the article stays as it is.

## UI Neumorphism

1. Why did you make it: for a project of your own, to learn, or because no library had the style?
2. Do you know of an app or company that uses it?
3. Is there anything you would design differently today?

## Dino's Adventure

1. What made you start a platform game in 2021, and why without a game engine?
2. Who drew the pixel art? If it came from an asset pack, the page should credit it.
3. What brought you back to it in November 2026?

## Flashcards

1. What were you studying, or who was it for, when you started it at the end of 2019?
2. Do you use it yourself, and for what?

## Task Manager

1. Why build a to-do app of your own rather than use an existing one?
2. The article says that the first release of the rebuild was rolled back the same day because it looked different. Are you happy for that to be public?

## Beautiful Weather

1. The article says that the signing key for the first Play Store listing was lost. Are you happy for that to be public?
2. Roughly how many people had installed the first version?

## Splitify

1. Which trip, flat or group was it first made for?
2. The article says that the first database was deleted by its host while the project was paused. Are you happy for that to be public?
3. Can you send a screenshot of a group with made-up names, to use as the cover?

## Where each article's claims come from

Paths are in the project's own repository.

| Article           | Sources                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI Neumorphism    | `README.md`, `src/components/styles.css`, `src/util/`, `src/hocs/`, `src/transitions/`, the commit history from 11 May 2020 and the React 19 upgrade of 10 November 2026                                                                                                                                                                                                                                                                                              |
| Dino's Adventure  | `README.md`, `app/pcg/generator.js` (`jumpReach`, `canJump`, `validate`), `app/worlds/spec.js`, `functions/`, `tests/`, `docs/screenshots/`, the commit history                                                                                                                                                                                                                                                                                                       |
| Flashcards        | `src/utils/srs.ts`, `src/utils/markdown.ts`, `src/services/firebase.ts`, `knowledge/decisions/sm2-over-fsrs.md`, `knowledge/decisions/set-size-limit-900000-bytes.md`, `docs/specs/2026-11-02-usability-features.md`                                                                                                                                                                                                                                                  |
| Task Manager      | `docs/specs/2026-11-02-modernize-and-fix.md`, `docs/specs/2026-11-04-restore-original-design.md`, `functions/src/reminders.ts`, `knowledge/domain/local-dates.md`, `knowledge/decisions/google-sign-in-redirect-only.md`, `knowledge/decisions/saves-never-time-out.md`, `knowledge/decisions/ics-export-client-side.md`                                                                                                                                              |
| Beautiful Weather | `README.md`, `lib/services/weather_service.dart`, `knowledge/domain/provider-failover.md`, `knowledge/decisions/new-application-id.md`, `knowledge/decisions/vendored-flare-flutter.md`, `knowledge/decisions/widget-animated-icons.md`, `knowledge/decisions/widget-webp-frames.md`, `knowledge/decisions/widget-uses-last-place.md`, the commits of 2 November 2026                                                                                                 |
| Splitify          | `lib/splitify/service/minify-splits-service.ts`, `lib/offline/queued-writes.ts`, `knowledge/domain/debt-simplification.md`, `knowledge/domain/settlements.md`, `knowledge/decisions/offline-first-scope.md`, `knowledge/decisions/queue-offline-writes.md`, `knowledge/decisions/static-build-on-firebase-hosting.md`, `knowledge/decisions/sql-connect-database.md`, `knowledge/decisions/expense-edit-description-only.md`, `knowledge/decisions/multi-currency.md` |
