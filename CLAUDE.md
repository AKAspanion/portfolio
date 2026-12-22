<!-- GA-WORKFLOW:START -->
<!-- ga:rules da176275b5fe -->

## How work flows here

Use these skills without being asked; the developer shouldn't have to name them. Say in one line which one you're using and why, so they can redirect you.

- **A product's first screens, or whenever the look isn't decided:** `ga:design-brief` writes a design brief and a ready-to-paste prompt, for Claude Design or a design team. The finished design comes back through `ga:feature-screens`. Start from the landing page and the main flow, not a single feature.
- **Optional steps are suggested, never run unasked.** Beyond a plan for multi-step work, the end checks and the knowledge, every step is the developer's to take: test-first, screens first, a spec, a grill, the final and security review, a video on the merge request, a worktree. Offer the ones that fit a change in one line, run a step on their yes or when their own step (`workflow show`, "yours") says so, and record each answer with `ga.mjs workflow choice <step> yes|no` (`--always` for always or never): their answers become the way ga:autopilot works for them.
- **House rules:** before writing code, read `knowledge/project/conventions.md` when it exists, and follow it. Where the code you're changing does otherwise, say so rather than picking one.
- **While building:** `ga:debug` when something fails and the cause isn't obvious.
- **Where a plan run stands:** `ga.mjs run status` reads each run's ledger: tasks done out of the plan's total, the task in hand and its fix round, the checkpoints, rulings and provisional rulings so far. Run it when the developer asks how far the work has got, rather than piecing it together.
- **Before saying it's done:** `ga:verify`. `ga:review` when the developer asks for one, or says yes to the review at the end of a plan run.
- **Commands:** typecheck `pnpm run type-check`, lint `pnpm run lint`, format-check `pnpm exec prettier --check .`, test `pnpm test`, e2e `pnpm exec vite build && pnpm run test:e2e`. Fix lint with `pnpm run format` before fixing it by hand. Run these as written. An app's `AGENTS.md` may list its own under Commands.
- **Anything the client hands over** (documents, an API collection, a design or a Figma link, their code): `ga:knowledge-import` files it, asks the one question it needs and runs the skill that learns it. For what's already in place, use those directly: `ga:knowledge-from-docs` for `intake/`, and `ga:knowledge-from-code` for an existing codebase with little knowledge, or the client's code copied into this project, keeping their structure and updating the knowledge base that's there. Drafts are reviewed by a person: suggest `/ga:knowledge-review`.
- **A Figma frame to build** ("build this frame", "implement this screen from Figma"): `ga:feature-plan`, which captures each frame once and builds it in the project's own components and theme. Nothing calls Figma during the build.
- **Estimating a new build for a proposal:** suggest `/ga:proposal`, which the developer starts. It grills out every gap in the client's documents and prototype, freezes the workflows, and writes the GeekyAnts estimate, plus the client's own format when they gave one. Never estimate from a template of your own.
- **Knowledge:** `ga:knowledge-ask` before searching the code, `ga:knowledge-save` for every feature, decision or changed requirement, and `ga:knowledge-check` at the end. `ga:knowledge-share` shares research or a standard with other teams through the knowledge commons, and finds or pins theirs. The knowledge section below has the rules.
- **Write down what's agreed, as it's agreed.** A design section approved, an answer to a question, a trade-off chosen: record it with `ga:knowledge-save` before moving to the next step, a decision in `decisions/` and an answer on its question. A spec or plan may restate it, but they are scaffolding for the build; the knowledge base is what lasts. A later session can't read this conversation, and a teammate never could.
- **Shell:** it's the developer's shell (zsh on a Mac by default), and nothing set in one Bash call reaches the next. Call the CLI by its full path, every time, `node "<plugin>/scripts/ga.mjs" …`: the `ga CLI:` line at session start gives it, and so does a skill; each `ga.mjs` command named here means that path. Never put a command with its arguments in a variable: after `G="node …/ga.mjs"`, zsh runs `$G …` as one word, a program called "node …/ga.mjs". Keep only a path in a variable, quoted, `node "$G" …`, and one path per variable. Quote a word that starts with `=`: zsh reads an unquoted `=====` as a command lookup and fails, so write `echo '====='`. Quote globs meant for a program, use `sed -i ''` on macOS, and never `git stash`.
- **Finishing:** `ga:feature-ship`. When a feature with a prototype under `design/<feature>/` ships, delete the prototype and its `compare/` screenshots, point the concepts that linked them at the real routes and components, and run `ga:knowledge-check`.

### This project's workflow

Set in `.ga/config.json` under `workflow`. `/ga:workflow` asks the developer and sets it; `ga.mjs workflow show` prints it. When the developer states a way of working, record it with `ga:workflow` before acting on it, in the middle of a plan run too: kept only in this conversation, it is lost at compaction, and no subagent, reviewer or later session ever sees it. A step that is only how they work ("I don't write specs") is theirs, with `--me`, not the team's. "Don't stop" or "don't ask me" is `run.unattended true`; "commit once at the end" is `git.commit plan`; "I'll commit myself" is `git.commit manual`; "no checkpoints" is `run.checkpoints none`. Follow it over any skill's own default: where a skill and this list differ, this list wins.

- Go from a request to a plan: `ga:feature-plan` asks only what blocks the plan, in its first message, and the plan is the one approval before the build. `ga:feature-spec` is for large work (a new subsystem, several features at once, a data model, an API and screens together, or more than about ten tasks), once the developer says yes to a spec, and for an idea they ask to explore.
- When a requirement is unclear or risky, offer to grill it with `ga:grill`, in the same message as your other questions.
- For a change with a screen, offer `ga:feature-screens` before technical design; go ahead without it if the developer declines.
- No spec file unless the developer wants one: when the work is large (a new subsystem, several features at once, a data model, an API and screens together, or more than about ten tasks), suggest one in a line of the plan's message, as an option rather than a step, with test-first (TDD) or spec-driven (SDD) where either fits; write it with `ga:feature-spec` only on a yes.
- A small change (one file, or a few lines across two, with no new route, model, screen or dependency) is made directly: no plan and no plan run; record what it changes in the knowledge base as usual (`ga:knowledge-save`), run the end checks narrowed to it (`ga.mjs run checks --since HEAD`), and commit it as `git.commit` says. Anything bigger: `ga:feature-plan` breaks it into tasks before it's built. Unsure which? Ask in one line: "Small enough to do directly, or plan it?" While a plan is running in this session, a change the developer asks for that belongs to it goes into that plan: edit the plan (a new task, or a change to one not yet built), run `ga.mjs run check <plan>`, log it with `ga.mjs run log note <plan> --text "Plan changed: <what, why>"`, and carry on, with no new plan and no new approval unless it changes what was approved (then ask in one line). One that doesn't belong to it is done directly when small, or gets its own plan once this run finishes, or now if the developer says so.
- Offer test-first (`ga:tdd`) for new behaviour, as an option in the plan's message; build test first only on a yes, or when the developer's own steps say so. Tests written after the code are fine.
- Build in the current checkout, on a feature branch; don't create worktrees (a parallel wave's per-task worktrees are the executor's own).
- A developer may keep their own steps in `.ga/people/<git email>.json` (`ga.mjs workflow set --me`). The session start names them, and for that developer's own work they replace the matching rule above.
- This project builds at the fast pace: a feature aims at about 30 minutes from plan to merge request, and the developer gets the code first. A plan keeps to five tasks or fewer, with a chain of three or fewer: one foundation task, then a slice per app that consumes only the foundation. Implementers run on sonnet, except a task tagged `security`, dispatched on opus; tasks run only the tests they write, and nothing else runs unless the developer asks or the policy names it. `ga.mjs workflow set run.pace thorough` reviews and checks every task instead.
- Carry out plans with `ga:feature-build-team`: a fresh implementer for each task.
- Tasks that touch nothing in common run side by side. Whenever a task finishes, `ga.mjs run ready <plan>` says which tasks to start, from each task's Files, Knowledge and Interfaces: a task starts as soon as the tasks it waits for are in. A task touching a shared package, the root manifest, the lockfile or the database schema runs alone; when more tasks are ready than may run at once, the ones with the longest chain still ahead of them start first. A task built beside another is built in its own worktree, and merged back as soon as it's built. While the plan runs, every task is committed on the run's branch, whatever `git.commit` says; `git.commit` decides what the finish leaves.
- At most 5 tasks are built at once.
- Stop only at the stops the developer names for a run, which are always honoured.
- When the approved design, the spec and the knowledge base disagree, stop and ask. Never settle it alone.
- When the plan turns out to be wrong, decide, record the ruling in the ledger, and carry on; stop only if every way forward is a guess.
- A final-review finding gets at most 2 review-and-fix rounds; then each open finding is ruled on in the run's ledger, and one that leaves every way forward a guess stops the run.
- Before a plan's first task, start the project's dev servers with `ga.mjs run dev`: it returns at once, and every task built in place or merged back reloads in the running apps. Give the developer their addresses with the dashboard's link. Leave them running at the finish, say so, and say that `ga.mjs run dev --stop` ends them; the end's e2e run reuses them.
- A task is security-sensitive when the plan tags it `security`: `ga:feature-plan` tags every task touching auth, sessions, secrets, encryption, permissions, personal data, uploads, outbound URL fetches, allowlists or rate limits.
- No task is reviewed on its own. Once every task is built, ask the developer one question with AskUserQuestion: "Run the final review and the security review of this branch now?", with four answers: **Yes, always**, **Yes, this time**, **No, this time**, **No, never**. Record it with `ga.mjs workflow choice review yes|no`, adding `--always` for "always" and "never" (it keeps it as their own `review.when`), and log it with `ga.mjs run log note`. A review is `ga-final-reviewer` and `ga-security-reviewer` reading the whole branch side by side, then one bounded fix wave. An unattended or headless run asks nothing: it follows the developer's pattern (ga:autopilot passes it), and with none it doesn't review, and its final message says the branch wasn't reviewed and that "review it" starts one. A saved answer is the developer's own `review.when`, and the session start names it.
- The final review covers spec compliance, code quality, security, a visual comparison with the approved design, for screens. Security is its own reviewer: `ga-security-reviewer` reads the whole branch beside `ga-final-reviewer`, in the same message, once every task is built.
- A Minor finding never enters a fix round: record it in the ledger as `Task <N>: minor (deferred): <one-liner>`, and the final review decides which must be fixed before merge.
- The final review uses no extra review agents.
- Screens are compared with the design at 390 and 1280 pixels wide.
- A task runs no checks: only the tests it writes, each alone, by name, to watch it fail and then pass. Every check runs once, at the end.
- Before the work is done, run smoke (`ga.mjs run smoke --since <the branch's base>`: the apps and the routes the branch adds start and answer, and no app's latest compile failed), typecheck (`pnpm run type-check`) and lint (`pnpm run lint`). Run those for what the branch changed, in one command: `ga.mjs run checks --since <the branch's base> --only typecheck,lint --run` runs each, narrowed to the packages it changed and those that depend on them, and fails only on an error in a file the branch changed; one only in files it didn't touch is `pre-existing`, said in the merge request, not fixed here. Test and e2e run only when the developer asks ("run the tests", "run e2e", "run all checks"): `ga.mjs run checks --since <the branch's base> --only <checks>` gives each command, narrowed to what changed. Then `ga:verify`: read the output, don't assume it.
- Commit at the end of each step: each spec, each approved design, each task. In a plan run the implementer commits its task, and the task is complete then. Stage the step's files by name, never `git add -A`, with the knowledge that describes them in the same commit.
- Commit messages are plain sentences.
- Build on a branch named `feat/<topic>`. Work on a ticket (a plan with a `**Ticket:**` line) takes its branch name from `ga.mjs ticket branch <ticket> --topic <topic>`, which puts the key in it.
- Branch from, and merge back into, `master`. Until ga's own setup is on `master` (`git cat-file -e master:.ga/config.json` fails), branch from the branch that holds it, and say so: a branch cut from `master` then has no `knowledge/` and no `.ga/`.
- Ask before pushing.
- Ask before opening a merge request.
- At the finish, when the branch changed something a person sees (`pr-video.mjs status`: `video` true; never for tooling, backend or config only), offer a video of the feature and its screens in the merge request: the project's Playwright MCP films each browser check (`.ga/playwright-mcp.json`) and an app's end-to-end tests run as `pr-video.mjs record --app <app> --base <base>`, so it is mostly filmed already (`pr-video.mjs status`). On a yes, record only what is missing and open the merge request with `pr-video.mjs attach --body`'s markdown in it. Record the answer with `ga.mjs workflow choice video yes|no`, adding `--always` when they say always or never.
- Keep the branch's commits as they are when it's finished; don't squash.
- No task edits the knowledge base: each task's report lists the concepts it changed. Once the code is final (the final review's fixes committed), one agent writes them all and runs the knowledge gates, in this checkout, while the end checks run (ga:feature-ship's after-finish.md, Before the push). Its commit is on the branch before the push: the knowledge goes in the merge request with the code.
- The knowledge job runs `knowledge stale` over the branch and rereads and fixes each concept it lists, or records it as still true.
- Suggest `/ga:knowledge-review` for knowledge drafted in the work.
- Specs are written to `docs/specs/<YYYY-MM-DD>-<topic>.md`.
- Plans are written to `docs/plans/<YYYY-MM-DD>-<topic>.md`. A run's working files (ledger, briefs, reports, review diffs) live in `.ga/runs/<plan>/`, which git ignores.
- When a run finishes, keep its ledger beside the plan as `<plan>.record.md`, and delete the rest of `.ga/runs/<plan>/`.
- Start subagents by these agent types, whose model the policy fixes, rather than choosing one yourself: `ga-implementer` (sonnet), `ga-reviewer` (opus), `ga-security-reviewer` (opus), `ga-final-reviewer` (opus), `ga-explorer` (sonnet). Security-sensitive tasks go to `ga-security-reviewer` for review.

Never configurable, whatever the project sets:

- Ask before anything destructive or irreversible.
- Never read, copy or print a secret.
- Never push to a shared branch unless asked.
- Only a person sets a `human:` review mark.

<!-- GA-WORKFLOW:END -->

<!-- OKF-BASELINE:START -->
<!-- ga:rules 72db79b28dce -->

## Knowledge base (OKF v0.2)

- **Where knowledge lives:** `knowledge/`, an [Open Knowledge Format](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md) v0.2 bundle. Every `.md` file under it other than `index.md`, `log.md`, and anything under `log.d/`, is one concept: one unit of knowledge, one file, identified by its path with `.md` stripped. Log entries are not concepts.
- **Read `knowledge/` before you search anything.** When you need to understand how something works, consult the bundle _first_ -- before grepping, globbing, or exploring the codebase. It records the _why_ that the code itself cannot. Falling back to a code search is correct only once the bundle has come up short.
- **Nobody has to ask you.** Keeping and using the bundle is part of every task, not a command the developer runs: load the `ga:knowledge-ask` skill whenever you need a fact about this project, `ga:knowledge-save` in the same change that adds or changes a feature, alters a decision, requirement, port, env key, route or model, or makes a choice worth a reason (a cycling button rather than a dropdown, and why), and `ga:knowledge-check` before you call a change done. When the bundle and the code disagree, say so and fix whichever is wrong; don't silently trust either.
- **Where to look first:** `/ga:knowledge-ask` searches the bundle and reads the current version of each concept. Starting a task, it also assembles the context for the whole work item.
- **How to read it:** follow `knowledge/index.md` -> subdirectory `index.md` -> concept. Check each concept's `type` to know what you're looking at, and weigh it: a concept with no `verified` key is _unverified_, one verified only by non-`human:` actors is _machine-confirmed_, one verified by a `human:<id>` actor is _human-reviewed_. Treat unverified concepts, `status: draft`, and anything past its `stale_after` date with more skepticism than current, human-reviewed knowledge -- and say so when you rely on them.
- **How to write it:** knowledge is written as part of normal development, like a test suite. When you learn something durable -- an architectural decision, an API contract, a non-obvious constraint, a playbook -- add it as a concept rather than leaving it in a commit message. The **one required frontmatter field is a non-empty `type`** (free-form, e.g. `Architecture Decision`, `Convention`, `Runbook`); `title` and `description` are strongly recommended because `description` is what the index and the map below show. Record `generated: { by: <actor>, at: <ISO 8601> }` on anything you author (`<producer>/<version>` for an agent, `human:<id>` for a person). Each subdirectory's `index.md` lists its concepts from their `title` and `description`, written by `knowledge map`: write the concept, run map, and never edit between the index's generated markers.
- **Why and where, not what:** the bundle records what the code can't say (decisions and their reasons, requirements, domain rules, outside constraints, open questions) and _where_ each fact lives. Values the code already states (ports, env keys, versions, routes, schemas, module lists) stay in the code: point at the file that holds them instead of copying the value, which goes stale the first time the file changes. To answer "what is X", follow the pointer and read the file. The one exception is a value that is itself a decision, e.g. `MAX_UPLOAD_MB = 15` because of the provider's limit: record the reason, with the value in backticks so it can be checked. **Don't write what isn't built:** "not built yet", "no routes exist yet", "still to come" are true the day they're written and false after the next feature. Say what's planned in a requirement or feature concept, and let the code, and each concept's `## Sources`, say what exists.
- **Lists the code holds are generated:** an api's routes, a web app's pages and the data models go in a generated section, two marker lines such as `<!-- GA-GENERATED:routes apps/api -->` and `<!-- GA-GENERATED:END -->` (kinds: `routes`, `screens`, `models`; then the directory to read). `knowledge map` rebuilds what's between them from the code, so never edit inside one; write the why around it.
- **A changed concept keeps its history:** when an edit changes what a concept says (an approach, a rule, a behaviour, not wording), add one line to its `## History` section, newest first: `- YYYY-MM-DD: was <before>; now <after>, because <why>. See <decision>.` The full old text stays in git. A Requirement or Decision isn't edited but superseded, which keeps both. verify skips `## History`, since it describes what used to be true.
- **Questions stay, answered or not:** a question in `questions/` keeps its file when it's answered. Its `## Status` changes from `Open` to `Answered: <the answer>. See <decision>`, and the answer itself is recorded as a decision. `knowledge questions` lists the open ones, and the answered ones, separately.
- **An answered question is answered everywhere:** in the same change, fix each concept that still calls it open (a line such as "how titles are generated is open", or a list of open questions): say what was decided, and link the decision. `check` notes each one it finds.
- **A fixed finding reads as fixed:** when its `## Status` becomes `Fixed …`, its title starts "Fixed:" and its title and description put the defect in the past tense ("emails weren't normalised"), so the index and the map stop announcing a bug that's gone.
- **One fact, one concept:** state each fact where it belongs (a rule in its decision, a behaviour in its feature, a shared pattern in the design system) and link to it from everywhere else. A fact restated in several concepts drifts: one copy gets fixed and the others don't.
- **Checkable claims:** write the value inside the backticks, for example `` `MAX_UPLOAD_MB = 15` `` or `` `POST /uploads` ``, so it can be compared with the code.
- **The tracking fields:** `work_item` is the tracker key the concept belongs to (`PAY-1042`, `tmp-<slug>`, or `"group/proj#12"` -- **quoted whenever it contains `#`**, which otherwise starts a YAML comment). `superseded_by` names the one concept that replaces this one; it is written by the supersede command, never by hand. `pinned_from` and `pinned_version` mark a concept copied from the central repository, and are set together: `commons pin` (`ga:knowledge-share`) writes them for a doc from the knowledge commons, into `knowledge/commons/`. **Never edit a pinned concept**: it changes in the commons, and pinning again moves it.
- **Changing a Requirement or Decision:** never overwrite one. `/ga:knowledge-save` adds the new concept and records that it replaces the old one, both ways, in the log. **Before acting on a Requirement or Decision, check it is current** with `/ga:knowledge-ask`, which follows the chain to the latest version.
- **A draft is edited; a decision others rely on is superseded:** a Requirement or Decision still `status: draft`, that nobody outside the work in hand relies on yet, is edited in place, with a `## History` line saying what it said before and why it changed. Once a person has confirmed it, or it has shipped, others rely on it: supersede it instead, so both stay.
- **Guardrails:** **never invent data** -- if a `type`, URL, or field value is unknown, ask rather than guessing. **Preserve unknown frontmatter keys** you did not write. **Don't impose a taxonomy** -- add the subdirectory a concept actually needs instead of reorganizing to fit a scheme. **Broken links in a concept are acceptable**: a link to a concept that doesn't exist yet marks not-yet-written knowledge, and check lists each one as a note so a typo still shows. An `index.md` entry must point at a concept that exists. **Stay minimal** -- one concept per unit of knowledge, no empty placeholder directories.
- **Logging requirement:** log every meaningful change **the same day**, one line each, with the `knowledge log` command (`ga:knowledge-save` shows it): it writes `knowledge/log.d/<YYYY-MM-DD>/<YYYY-MM-DD>-<slug>-<4 hex>.md`, in the day's folder, with a real timestamp and recompiles `log.md`. Knowledge changes use `Update` / `Creation` / `Deprecation`; codebase changes use `Feature` / `Fix` / `Refactor`; add `--work-item` when there is one. Milestones are logged too, with `--event` and `--ref <file>`: `spec-approved`, `plan-approved` and `run-finished`, so the log links each feature's spec, plan and build. Each entry records who made the change (`by: human:<email>`, from git, or `--by` for someone else) and `agent: claude-code` when Claude wrote it. Never write a `log.d` file by hand, never edit or delete an existing entry (to correct one, add another), and never edit `knowledge/log.md` or `knowledge/log.json`: both are generated and gitignored, `log.json` being the same log as data, to filter by person, kind or date.
- **Keeping it current:** run `/ga:knowledge-check` after adding, renaming or replacing a concept, and before finishing a change to code a concept describes: it also compares each concept's backticked claims with the code, and notes any file a concept's prose names that its `## Sources` leaves out. `knowledge stale` then lists each concept whose Sources files changed on this branch after the concept's own last change: reread those, since prose goes stale where no check can see it, and record one that's still true with `knowledge reread <id> --by <who>` so it drops off the list until its Sources change again. It regenerates the map below and this section, compiles `log.md`, and runs the conformance check. The check fails on: a missing or unparseable frontmatter block; a missing `type`; a malformed `index.md`, or one linking to a file that doesn't exist; a `work_item` that is not a tracker key or has an unquoted `#`; a `superseded_by` naming a concept that does not exist, or more than one; a `supersedes` field; a supersession cycle; `pinned_from` without `pinned_version` or the reverse; and a `log.d` entry with unparseable frontmatter, a `type` other than `Log Entry`, a non-ISO `date`, an unknown `kind`, an empty body or invalid `op` fields. Missing descriptions, stale dates, broken links in concepts, a finding with no `## Status` (or a fixed one whose title doesn't start "Fixed:"), a question with no `## Status` of `Open` or `Answered: …`, a `## History` line without its date or out of order, and possible unrecorded supersessions come back as advisory notes, never errors.
- **Don't copy framework documentation into a concept.** Each app's `AGENTS.md` describes how to work in that app; a copy of it here goes stale the day it is written. Link to it instead, and record what is true about _this_ project.
- **Sources point at the code once it exists:** a feature, API, app, data or package concept lists the files that build it under `## Sources`, not only the spec, plan or intake it came from. Those don't change when the code does, so neither verify nor `knowledge stale` could see the concept fall behind; verify notes one that cites only documents.
- **A review mark covers the text it was given on:** once a concept's body changes after its `verified` mark, the mark no longer counts, and check says so. Never set a mark yourself, and leave a `human:` one as it is: a person confirms the concept again with `/ga:knowledge-review`. A stale `ga-plugin/verify` mark may simply be deleted.

<!-- OKF-BASELINE:END -->

<!-- OKF-KNOWLEDGE-MAP:START -->

## Knowledge map

_Generated from `knowledge/`. Do not edit by hand._

### apps

- [spanion-portfolio (web)](knowledge/apps/spanion-portfolio.md) _(Application)_ — The portfolio web app at the repository root — Vue 3, Vite, Vuetify, Pinia, Vue Router and vue-i18n in TypeScript.

### data

- [Content model](knowledge/data/model.md) _(Data Model)_ — The portfolio's content — projects, experience, skills, nav items and social links — typed in src/content.ts and stored as JSON per locale, with images found by basename.

### decisions

- [Every deploy carries AdSense](knowledge/decisions/adsense-required-for-deploy.md) _(Decision)_ — A production deploy must have VITE_ADSENSE_CLIENT set; deploy.yml failing without it is intended. Leaving it empty is for local builds only.
- [Blog posts are written in a TipTap editor and stored as JSON](knowledge/decisions/blog-editor-json.md) _(Decision)_ — Posts are written in a WYSIWYG TipTap editor and saved as its structured JSON, which the public page turns into HTML through the same fixed set of elements — never as stored HTML.
- [Blog posts are managed in a Firebase-backed web manager](knowledge/decisions/blog-firebase-manager.md) _(Decision)_ — The blog's posts are written and published in a web manager on the live site, signed in with the owner's Google account only, and stored in Firestore with images in Firebase Storage.
- [The blog owner is identified by a verified Google email in the security rules](knowledge/decisions/blog-owner-identity.md) _(Decision)_ — Only a verified Google sign-in with the owner's email may read drafts or write posts and images; the email is written into the Firestore and Storage rules, not looked up.
- [Each blog post is written in one language](knowledge/decisions/blog-posts-single-language.md) _(Decision)_ — A post is written once, in English or Hindi, and shown as written whatever the site's language; the blog's own labels still follow the site language.
- [A Cloud Function serves the blog's public pages to crawlers and link previews](knowledge/decisions/blog-seo-function.md) _(Decision)_ — /blog, /blog/:slug, /sitemap.xml and /blog/rss.xml go through a Cloud Function that fills the site's index.html with each page's tags, structured data and article, so bots that don't run JavaScript see real content.
- [Consent through Google, privacy policy at /privacy](knowledge/decisions/consent-and-privacy-policy.md) _(Decision)_ — Ad consent is left to Google's own AdSense consent message; the privacy policy it points to lives at /privacy in English and Hindi and is not linked from the site.
- [pnpm is the package manager](knowledge/decisions/pnpm.md) _(Decision)_ — The project installs and runs scripts with pnpm, locally and in CI and deploys, at the version pinned by packageManager; the dependency overrides live in pnpm-workspace.yaml.
- [Component styles are scoped](knowledge/decisions/scoped-component-styles.md) _(Decision)_ — Single-file components use <style scoped> only; the existing global <style> blocks are debt to convert.

### design-system

- [Accessibility](knowledge/design-system/accessibility.md) _(Convention)_ — The accessibility rules the site follows — real links and buttons with labels, visible focus, inert backgrounds, reduced motion, decorative effects hidden — and the axe check that guards them.
- [Components](knowledge/design-system/components.md) _(Component Inventory)_ — The site's own components and composables — the fixed page chrome, the animated cursor, and the hover and reveal effects — and where each is used.
- [Design tokens](knowledge/design-system/tokens.md) _(Design Tokens)_ — The type scale and fonts in src/styles/main.css, and the light/dark greys that are written directly into components rather than kept as theme tokens.

### domain

- [Ads only on screens with content](knowledge/domain/ads-on-content-pages.md) _(Business Rule)_ — AdSense loads on the home page and on blog pages that show posts, only after their content has rendered — never on the intro, a 404, a redirect, an empty blog list or the blog manager.
- [Ads only on screens with content](knowledge/domain/ads-only-with-content.md) _(Business Rule)_ — AdSense is loaded only on the home page after its content has rendered, never on the intro, a 404 or a redirect — to meet AdSense's publisher-content policy.
- [English and Hindi stay in step](knowledge/domain/locale-parity.md) _(Business Rule)_ — Hindi must have exactly the English UI-string keys and the same number of content items, and every image, icon and link the content names must exist — enforced by unit tests.

### features

- [Navigation menu](knowledge/features/navigation-menu.md) _(Feature)_ — The full-screen menu opened from the hamburger button — jumps to a home section from any page, holds the theme and language toggles, and manages keyboard focus.
- [Not-found page and old URLs](knowledge/features/not-found-and-redirects.md) _(Feature)_ — Old section URLs redirect to the home page, every other unknown path shows a noindex 404 page without ads, and a stale chunk after a deploy triggers one reload.
- [Portfolio home page](knowledge/features/portfolio-home.md) _(Feature)_ — The one page a visitor reads — an intro, then projects, skills, experience and contact sections — with the intro delay, deep links by hash and hover previews.
- [Privacy policy page](knowledge/features/privacy-policy.md) _(Feature)_ — The privacy policy at /privacy in English and Hindi, unlinked from the site and listed in the sitemap; while shown it names itself as canonical and requests no ads.
- [Theme and language](knowledge/features/theme-and-language.md) _(Feature)_ — Light/dark theme and English/Hindi language, chosen in the menu, remembered per browser in localStorage, with the OS colour scheme as the first default.

### integrations

- [Firebase Hosting](knowledge/integrations/firebase-hosting.md) _(Integration)_ — Where the built site is served from — the project, the SPA rewrite, security headers and cache rules in firebase.json, and how deploys reach it.
- [Google AdSense](knowledge/integrations/google-adsense.md) _(Integration)_ — Display ads on the home page — the build-time site tag, ads.txt and app-ads.txt from VITE_ADSENSE_CLIENT, and the script loaded on demand at runtime.

### operations

- [Environment](knowledge/operations/environment.md) _(Runbook)_ — The one build-time variable, VITE_ADSENSE_CLIENT, and the GitHub Actions variables and secret the deploy needs — where each is set and read.
- [Run locally](knowledge/operations/run-locally.md) _(Runbook)_ — How to get the site running on a developer machine, preview the production build, and deploy by hand.

### project

- [Architecture](knowledge/project/architecture.md) _(Architecture)_ — A static Vue 3 single-page app on Firebase Hosting with no backend — startup order, data flow from JSON to screen, and the build-time AdSense step.
- [Conventions](knowledge/project/conventions.md) _(Conventions)_ — How code is written in this repository — file layout, naming, component style, error handling, tests, lint, git and the commands to run.
- [Overview](knowledge/project/overview.md) _(Project Overview)_ — spanion.in — Ankit Kumar Pandit's single-page, English/Hindi portfolio site; what it shows and its parts.

### quality

- [CI and deploys](knowledge/quality/ci.md) _(Runbook)_ — GitHub Actions — checks and e2e on every pull request, the full suite then a Firebase deploy on every push to master, CodeQL, and Dependabot.
- [Testing](knowledge/quality/testing.md) _(Test Strategy)_ — Vitest unit and component tests in jsdom, and a Playwright suite run against the production build on desktop and mobile with an axe accessibility check.

### questions

- [Does the site need ad consent?](knowledge/questions/ad-consent.md) _(Open Question)_ — AdSense loads on the home page with no cookie-consent banner or consent platform; is one needed for the site's visitors?
- [Must every deploy carry AdSense?](knowledge/questions/adsense-required-to-deploy.md) _(Open Question)_ — deploy.yml refuses to deploy without VITE_ADSENSE_CLIENT, while the README and the build plugin treat it as optional ("leave empty for no ads").
- [Scoped or global component styles?](knowledge/questions/scoped-vs-global-styles.md) _(Open Question)_ — Five single-file components use a global <style> block and seven use <style scoped>; which should new code follow?

### requirements

- [Personal blog](knowledge/requirements/blog.md) _(Requirement)_ — A public blog at /blog — a list and a page per post — and a Google-signed-in manager at /blog/manage where the owner writes, publishes and deletes posts with images.

### risks

- [Technical debt](knowledge/risks/debt.md) _(Technical Debt)_ — Known rough edges worth fixing — colours scattered through templates, a service-worker tombstone to keep, a hard-coded email, and inconsistent style scoping.

### security

- [Data protection](knowledge/security/data-protection.md) _(Security)_ — The site has no accounts and collects nothing; what it stores in the browser, the HTTP security headers Firebase sends, and how outbound links and URL input are handled.

<!-- OKF-KNOWLEDGE-MAP:END -->
