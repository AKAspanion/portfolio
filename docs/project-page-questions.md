# Questions about the project pages

The 14 articles in `src/content/projects/` say only what each repository's code, history and documents show. The questions below are what they can't say. Each has the sentence it would add, or the one it would change. If you leave one unanswered, the article stays as it is.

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

## Lens-n-Light

1. How did you come to make it, and is the photographer still using it?

## Video Chat Room

1. What did you want to find out by building it: how WebRTC works, or something else?

## Grocery App Prototype

1. Whose design is it: your own, or one you found and built?
2. Where do the pictures in the welcome tour come from? If they are from a collection, the page may need to credit it.

## Snake Game

1. Why did you make it with Redux: to learn it, or for another reason?

## Notes App

1. Where do the pictures shown for an empty list come from?

## Feature Phone Clone

1. The article says that calls no longer work, because the server's address is gone. Are you happy for that to be public, or will you put the server back?

## GitHub User Search

1. The article says that one test passes even when its request fails. Are you happy for that to be public?

## Dog Training Website

1. Was it made for a client, for a friend or as practice, and was it ever used?
2. Can you make a cover without the contact details that the current one shows?

## Where each article's claims come from

Paths are in the project's own repository. Some claims in the eight newest articles come from trying the live sites on 27 December 2026.

| Article               | Sources                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI Neumorphism        | `README.md`, `src/components/styles.css`, `src/util/`, `src/hocs/`, `src/transitions/`, the commit history from 11 May 2020 and the React 19 upgrade of 10 November 2026                                                                                                                                                                                                                                                                                              |
| Dino's Adventure      | `README.md`, `app/pcg/generator.js` (`jumpReach`, `canJump`, `validate`), `app/worlds/spec.js`, `functions/`, `tests/`, `docs/screenshots/`, the commit history                                                                                                                                                                                                                                                                                                       |
| Flashcards            | `src/utils/srs.ts`, `src/utils/markdown.ts`, `src/services/firebase.ts`, `knowledge/decisions/sm2-over-fsrs.md`, `knowledge/decisions/set-size-limit-900000-bytes.md`, `docs/specs/2026-11-02-usability-features.md`                                                                                                                                                                                                                                                  |
| Task Manager          | `docs/specs/2026-11-02-modernize-and-fix.md`, `docs/specs/2026-11-04-restore-original-design.md`, `functions/src/reminders.ts`, `knowledge/domain/local-dates.md`, `knowledge/decisions/google-sign-in-redirect-only.md`, `knowledge/decisions/saves-never-time-out.md`, `knowledge/decisions/ics-export-client-side.md`                                                                                                                                              |
| Beautiful Weather     | `README.md`, `lib/services/weather_service.dart`, `knowledge/domain/provider-failover.md`, `knowledge/decisions/new-application-id.md`, `knowledge/decisions/vendored-flare-flutter.md`, `knowledge/decisions/widget-animated-icons.md`, `knowledge/decisions/widget-webp-frames.md`, `knowledge/decisions/widget-uses-last-place.md`, the commits of 2 November 2026                                                                                                 |
| Splitify              | `lib/splitify/service/minify-splits-service.ts`, `lib/offline/queued-writes.ts`, `knowledge/domain/debt-simplification.md`, `knowledge/domain/settlements.md`, `knowledge/decisions/offline-first-scope.md`, `knowledge/decisions/queue-offline-writes.md`, `knowledge/decisions/static-build-on-firebase-hosting.md`, `knowledge/decisions/sql-connect-database.md`, `knowledge/decisions/expense-edit-description-only.md`, `knowledge/decisions/multi-currency.md` |
| Lens-n-Light          | `README.md`, `src/pages/`, `src/components/LNLSearch.vue`, `src/components/LNLUploader.vue`, `src/helper/index.js`, `src/router/index.js`, the commit history                                                                                                                                                                                                                                                                                                         |
| Video Chat Room       | In the repository `zoom-clone`: `README.md`, `server/server.js`, `server/public/script.js`, `server/views/room.ejs`, `peer/index.js`, the commit history                                                                                                                                                                                                                                                                                                              |
| Grocery App Prototype | `README.md`, `src/views/`, `src/store/reducers/groceryReducer.js`, `src/services/api/mockGrocery.js`, `src/containers/MainContainer.jsx`, the commit history                                                                                                                                                                                                                                                                                                          |
| Snake Game            | `src/components/App.js`, `src/actions/types.js`, `src/components/style.css`, the commit history                                                                                                                                                                                                                                                                                                                                                                       |
| Notes App             | `README.md`, `package.json`, `src/pages/Notes.jsx`, `src/components/`, `src/hocs/useResizeObserver.jsx`, `src/services/storageService.js`, `src/reducers/`, the commit history                                                                                                                                                                                                                                                                                        |
| Feature Phone Clone   | In the app's repository: `README.md`, `src/App.js`, `src/components/`, `src/pages/main/MainPage.jsx`, `src/hooks/`. In the server's: `README.md`, `controllers/heroes.js`, `utils/heroesUtil.js`, `services/index.js`. The commit history of both                                                                                                                                                                                                                     |
| GitHub User Search    | `README.md`, `src/hooks/`, `src/pages/home-page/Homepage.jsx`, `src/services/fetch-github-user/`, the `*.test.js` files, the commit history                                                                                                                                                                                                                                                                                                                           |
| Dog Training Website  | `index.html`, `about/`, `contact/index.html`, `style.css`, the commit history                                                                                                                                                                                                                                                                                                                                                                                         |
