Notes App is a small notebook that runs on a single web page. A note has a title, some text and a date. You write it on one side of the screen, and it joins a list on the other, where you can open, edit, delete, sort and search what you have written.

It was built for a job interview. The task was to create a note-taking application in React, and it named three libraries to use: Bootstrap, its React version React Bootstrap, and React Calendar. The features were written over two days in July 2020.

## One form for two jobs

Adding a note and editing one use the same form. Press the pencil beside a note and its title, text and date are copied into the form, the page scrolls back to the top, and the Save button now reads Update. Discard empties the form and returns it to adding.

Only the title has to be typed. The date starts as today, the text can stay empty, and the button is disabled until there is a title. The date comes from the calendar under the form, which doesn't let you pick a day that has passed.

While a note is being edited, every delete button in the list is switched off. You therefore can't remove the note that is open in the form and then try to update something that is no longer there.

## Folding away on a small screen

On a wide screen the form and calendar stay open beside the list. On a phone they would push the list far down the page, so they fold into a single bar labelled Add Note. Tapping the bar opens them, and so does editing a note. Saving or discarding folds them up again.

The app decides this by watching its own width, with 768 pixels as the limit. Turning a tablet or resizing a window past that width folds or opens the form without a reload.

## Finding a note

Notes can be sorted by title, from A to Z, or by date, with the latest first. The search box narrows the list as you type and ignores capital letters. It looks at titles only, so a word that appears just in the text of a note won't be found.

An empty list can mean two different things, and the app tells them apart. If there are no notes at all, it invites you to add one. If there are notes but none match the search, it shows a different picture and suggests changing what you searched for.

Selecting a title opens the whole note in a window over the page, with its date at the bottom.

## Where the notes are kept

There is no account and no server. Each time something changes, the app writes everything it holds into the browser's own storage, and reads it back when the page is next opened. The sort order is saved with the notes, so it is remembered too.

That keeps the app simple, and it sets the limits. Notes stay in the browser where they were written, and they don't appear on your other devices. Clearing the browser's data for the site removes them, and there is no export to keep a copy.

## Where it stands

The app is still online and can be used as it is. Its code has had no new features since that July. The only later commits, in January 2021, added a screenshot and filled in the readme.
