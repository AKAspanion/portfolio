Task Manager is a to-do list that you can install. A task has a title, a description with formatting, coloured labels, and a date and time if it needs one. Tasks sit in two lists, Todo and Done, and you move one across by dragging it or pressing its check button. There is also a calendar with day, week and month views, a search box, and a choice of English or Hindi.

It is a personal list. Every account sees only its own tasks, and nothing is shared.

## A rebuild that had to look the same

The first commit is from September 2019, and the app was written in Vue 2. By November 2026 the version of Vue it used and the version of Vuetify, its set of interface components, were no longer supported. It was rebuilt on their current versions, with TypeScript and automated tests. The plan for that work listed every behaviour to keep and every known defect to fix.

The first release of the rebuild worked, and it was rolled back the same day. The newer Vuetify follows a later version of Google's design rules, so the icons, text, cards and spacing had all changed. The data was fine, but it no longer looked like the same app.

The answer was to bring the old design back on top of the new code. Each old screen was captured and used as the reference for its replacement, in light and dark, on phones and wide screens. Then the rebuilt version went out again. The home screen even returned to the old wording, down to "0 tasks today".

## Dates are harder than they look

A task due on 5 March is due on 5 March wherever you are. The old app read that date as midnight in UTC, the world's reference time. In the Americas that moment is still the evening before, so every task appeared a day early.

Now a date and a time are kept exactly as you typed them and are never treated as a moment in world time. Only one value is a true moment: the instant when the task is due, which reminders need. It is worked out from the date, the time and the time zone where you entered the task.

"Today" needed care as well. The old app worked it out once, when the page loaded, so a tab left open overnight showed yesterday. The new one checks again at midnight, and whenever you come back to it.

## Reminders

A reminder is a push notification in the hour before a task is due. A job on the server runs every five minutes, looks for tasks that will be due within the next 60, and notifies each device where you turned reminders on. Once one has gone out, the task is marked so it isn't sent twice. A reminder whose moment has already passed is never sent late.

There are limits on how many reminders one run will send, in total and for each account. They stop one very busy account from holding up everyone else's.

## Why Google sign-in never opens a popup

On most sites, "Sign in with Google" opens a small window. This app used to do that, and it was a problem on Android.

The Android version is a Trusted Web Activity, which is the website running full screen inside an app. A popup there can open as a separate tab, and the result often never makes it back. You choose your account, the tab closes, and nothing happens.

So every Google step is now a redirect: the page leaves for Google and then returns. That is true on the web too, even though popups work there, because one path is easier to test than two. The redirect stays on the app's own address, which matters because browsers now block much of what one site can store on behalf of another.

## Saving without guessing

When a save is slow, it is tempting to give up after a few seconds or to try again automatically. Either can leave you with the same task twice, because the first attempt may still arrive. This app does neither. The form keeps what you typed, tells you after 15 seconds that it is still saving, and waits for a real answer.

## Where it stands

The app is live and in active development. Opening it works offline, though loading and changing tasks needs a connection.

Several additions are designed but not built yet. One is exporting your tasks to another calendar. It will be a file you download and not a feed that a calendar subscribes to, because a feed would need a public address on the server for each person's tasks. The project has a rule against public server addresses of that kind, and a test that fails if someone adds one.
