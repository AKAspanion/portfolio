Lens-n-Light is a portfolio website for a photographer. Visitors browse the photos, read about the person behind them and send a message. The owner signs in to an admin page to add, change and remove photos, so new work appears without anyone editing the code.

Most of it was written between July and September 2019, with Vue and Vuetify. Firebase provides the sign-in, the database, the photo storage and the hosting.

## What a visitor sees

The photos sit in a grid with a tab for each category. Opening one gives it a page of its own, with a caption, a place and a description. Choosing the place looks it up on a map. Arrows move to the next or previous photo in the same category, and a share button offers the address to copy.

A round button in the corner opens search. It looks through photo captions and category names as you type, and also knows a few pages, such as "About" and "Contact". Picking a category switches to its tab, and picking a photo opens it.

The menu has a switch for the dark theme, and a choice of English, Hindi or Bengali.

## Hashtags without a tags field

Photos can have tags, but the upload form has no box for them. The owner types hashtags straight into the description.

When the site loads the photos, it searches each description for a `#` followed by letters, digits or underscores. Something like `#2019`, with no letters in it, doesn't count. The tags it finds are changed to lower case and taken out of the text, so the visitor reads a clean description with a row of small labels under it. Each label opens that tag on Instagram.

The database keeps the description exactly as it was typed. When the owner edits a photo, the hashtags are still there in the text, ready to change.

## The owner's side

The admin page lists the categories on one side and the chosen category's photos on the other. Uploading asks for a picture, a place, a caption and a description, and shows a preview first. The file goes into storage, and then a record holding its address and details goes into the database.

Two rules stop leftovers from building up:

- Deleting a photo removes both the record and the stored file.
- A category that still has photos in it can't be deleted. The page says why.

Messages sent through the contact form can be read on the same page.

The admin page is marked as such in the list of routes. Before opening it, the router waits for Firebase to report whether anyone is signed in. If nobody is, the visitor lands on the login page instead. Every other page opens without that check.

## Where it stands

The site is still online. Apart from a few fixes in June 2020, the changes since 2019 have been updates to the packages it uses, the last of them in January 2023.

It has a few limits:

- The list of every photo is fetched at the start, and sorting into categories and searching happen in the browser. That is simple, but the list grows with the collection.
- Photos are stored as uploaded. The grid loads the same file as the full view, with no smaller copy.
- Search works only in English. In the other two languages it shows a message saying so.
- The theme and language aren't remembered. Reloading the page brings back the light theme and English.
