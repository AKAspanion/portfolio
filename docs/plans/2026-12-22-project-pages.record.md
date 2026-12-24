# SDD ledger — plan: docs/plans/2026-12-22-project-pages.md

Plugin: ga 2.26.0 (102ee86)
Policy: git.commit=task; run.checkpoints=none; run.unattended=false; run.on-conflict=stop; run.on-plan-defect=rule; run.max-fix-rounds=2; review.when=ask; review.minors=defer; knowledge.update=end-of-plan
Run base: 17cc90ac3adf04809d41a7c22c5498af513d0ccc
Pre-flight: Tasks 1 and 2: createPortfolio, HeadMeta, headHtml and legacyPaths agree. Task 2's build renders project routes that Task 3 creates, and in its worktree they fall to not-found, which has an h1
Task 2: Ruling: The prerender fails the build when a public page resolves to not-found, naming the route — otherwise a missing project route would silently write 404 text into a project's file — one extra check to remove
Pre-flight: Tasks 1 and 3: findProject, loadArticle, projectHead and the string keys agree; Task 3 adds the project route to the router Task 1 rewrites
Pre-flight: Tasks 1 and 4: Task 1 names the Splitify cover before Task 4 makes the file, so only Task 4 tests that images exist
Pre-flight: Tasks 2 and 3: no shared file; a full vite build passes only once 2, 3 and 4 are all in, so Task 5 runs the first one
Pre-flight: Tasks 3 and 4: Task 3 tests home cards with page before Task 4 adds page to projects.json
Task 3: Ruling: Task 3 tests card links with stubbed content, not projects.json — Task 4 adds the page values in parallel — a test to simplify later
Pre-flight: Tasks 4 and 5, and each task against its own text: agree
Task 1: Ruling: The controller supplies the project facts, the about text and the Hindi labels in task-1-inputs.md — the brief names the keys but not the copy, and visitors read it — copy the owner corrects in the pull request
Task 1: started 2026-12-23 00:14
Task 1: agent implementer ae25f422e87dd04d9
Note: Task 1: controller fixed a type error in build/markdown.ts found by type-check; 24a00eb
Task 1: complete (commits 17cc90a..24a00eb, not reviewed)
Progress: 1/5 tasks — Task 1 Foundation: app factory, page heads, Markdown, project facts and strings — page heads, Markdown articles, project facts and labels in both languages are in
Task 2: started 2026-12-23 00:19 (worktree from 24a00ebea86b21f667eef7a63d602b7b459f6d5c)
Task 3: started 2026-12-23 00:19 (worktree from 24a00ebea86b21f667eef7a63d602b7b459f6d5c)
Task 4: started 2026-12-23 00:19
Note: Plan changed: Task 4 also replaces public/images/ss/weather.webp, a screenshot of the withdrawn Play listing, and fixes two Hindi card links that answered 404
Task 4: complete (commits 24a00eb..ffe2cde, not reviewed; written by the controller, as the plan says)
Progress: 2/5 tasks — Task 4 The six articles, their images and the corrected project cards — six articles, their images, 14 project cards with working links, and the questions for the owner
Task 3: agent implementer a9df8c49b06901eb5
Task 3: merged (8589676..8589676)
Task 3: complete (commits 8589676..8589676, not reviewed)
Progress: 3/5 tasks — Task 3 The project page, the about section and the home page's links — project page, about section, privacy link in the footer
Task 2: agent implementer a523695acaf87cc0d
Task 2: merged (bdfda94..bdfda94)
Task 2: complete (commits bdfda94..bdfda94, not reviewed)
Progress: 4/5 tasks — Task 2 Real HTML for every page, and Hosting that answers 404 — every public page is written as its own HTML at build time, with redirects and a real 404
Note: Tasks 2 and 3 on the merged branch: 197 unit tests, type-check and the first full build pass; main.ts now fetches a project's article before mounting, so it doesn't vanish on a direct load
Task 5: started 2026-12-23 00:28
Task 5: agent implementer ac14a8795228f97eb
Task 5: complete (commits ac78b45..ae11010, not reviewed)
Progress: 5/5 tasks — Task 5 End-to-end tests, the Hosting check and the blog's updated documents — 64 end-to-end tests pass, Hosting's redirects and 404 checked on the emulator, blog documents brought up to date
Note: Developer said yes to the final review and the security review, this time
Final review: started 2026-12-23 11:39
Note: End checks on ae11010: smoke pass, typecheck pass, lint pass
Final review: agent security-reviewer a7b215d37738f18f1
Final review: agent final-reviewer ac4aac2d83191149c
Final review: Ruling: Final review minors 5, 6 and 7 and the security review's three minors go into the fix wave — 5 and 6 are published claims the spec says must be true, 7 loses an error's cause, and the developer was told the security points would be fixed — a few extra lines in the fix commit
Final review: Ruling: vue-i18n moves to 11.4.22 or later on this branch — CI's production dependency audit fails on 11.4.18, so the pull request could not pass — a dependency bump inside a feature branch
Final review: minor (deferred): build/prerender.ts viewOf falls back to NotFound.vue's stylesheet for a public route it doesn't know
Final review: minor (deferred): build/prerender.ts and build/markdown.ts repeat the site's address instead of using SITE_URL
Final review: minor (deferred): NotFound.vue has no Privacy link, though the spec says every page
Final review: minor (deferred): The menu button shows with JavaScript off, where it does nothing
Final review: minor (deferred): index.html's static head repeats homeHead() and no test compares them
Final review: minor (deferred): Task Manager's cover shows a task that names a person: ask the owner
Final review: minor (deferred): dinos-adventure-boss.webp shows the boss half outside the picture
Final fixes: agent fixer a735df191fbd12e64
Final review: agent re-reviewer af08b12e8a76d1bef
Final review: minor (deferred): Back to a project whose article is slow shows an almost empty screen until it arrives, after a reload of /privacy (src/router/index.ts:98-102)
Final review: minor (deferred): Back within the 0.9 s slide, then Forward, opens the policy at its end (src/router/index.ts:96-110)
Final review: minor (deferred): A position left by Back or Forward is lost after a later reload, so the next Back lands on an older one (src/router/index.ts:112-128)
Note: End checks on ec84ac5: smoke pass, typecheck pass, lint pass; the fixer's runs on the same head: 223 unit and 88 end-to-end tests pass, production audit clean
Final review: complete (17 findings, 10 fixed, 0 parked, 7 deferred; the re-review added 3 deferred Minors)
Open finding: [findings/prerender-unknown-route-stylesheet](../../knowledge/findings/prerender-unknown-route-stylesheet.md) — a new public route would get the not-found page's stylesheet
Open finding: [findings/site-address-repeated-in-build](../../knowledge/findings/site-address-repeated-in-build.md) — the site's address is repeated in the build's code
Open finding: [findings/not-found-page-has-no-privacy-link](../../knowledge/findings/not-found-page-has-no-privacy-link.md) — the not-found page has no privacy link
Open finding: [findings/menu-button-shows-without-javascript](../../knowledge/findings/menu-button-shows-without-javascript.md) — the menu button shows where it does nothing
Open finding: [findings/index-html-head-is-overwritten](../../knowledge/findings/index-html-head-is-overwritten.md) — index.html's page head repeats homeHead() and is overwritten
Open finding: [findings/task-manager-cover-names-a-person](../../knowledge/findings/task-manager-cover-names-a-person.md) — Task Manager's screenshot shows a task that names a person
Open finding: [findings/dino-boss-image-framing](../../knowledge/findings/dino-boss-image-framing.md) — the boss fight image shows the boss half outside the picture
Open finding: [findings/back-to-slow-article-shows-empty-screen](../../knowledge/findings/back-to-slow-article-shows-empty-screen.md) — Back to a slow article can show an almost empty screen
Open finding: [findings/forward-after-quick-back-opens-at-end](../../knowledge/findings/forward-after-quick-back-opens-at-end.md) — Forward after a quick Back opens a page at its end
Open finding: [findings/scroll-position-lost-after-reload](../../knowledge/findings/scroll-position-lost-after-reload.md) — a position left by Back or Forward is lost by a later reload
Final fixes: agent knowledge aa8e8d9ce2d679b4d
Note: Developer's yes to rewriting the unpushed commits from Task 4 on, to drop one line of docs/project-page-questions.md: the files are unchanged, the commit ids below are the new ones, and the commit that only removed the line is gone
Note: Knowledge written in c866fac: verify 682 passed, 0 failed; stale none; lint pass. Developer's yes to the push and the pull request
Run: finished 2026-12-23 12:48
