# Findings

<!-- GA-GENERATED:index -->

- [Back to a slow article can show an almost empty screen](back-to-slow-article-shows-empty-screen.md) - After a reload of another page, Back to a project whose article is slow to arrive can leave the screen almost empty until it does, on a desktop.
- [The boss fight image shows the boss half outside the picture](dino-boss-image-framing.md) - The image in the Dino's Adventure article that illustrates the boss fight cuts the boss off and hides the dinosaur behind it.
- [Forward after a quick Back opens a page at its end](forward-after-quick-back-opens-at-end.md) - Going Back during the page slide, then Forward, opens the page that was never shown at the old page's scroll position, such as the policy at its end.
- [index.html's page head repeats homeHead() and is overwritten](index-html-head-is-overwritten.md) - The title, description and structured data written in index.html are replaced by homeHead() in every build and in the running app, and nothing compares the two, so editing the HTML changes nothing that ships.
- [The menu button shows where it does nothing](menu-button-shows-without-javascript.md) - The built HTML includes the menu button, which does nothing with JavaScript off, or when an article fails on a direct load and the app doesn't mount.
- [The not-found page has no privacy link](not-found-page-has-no-privacy-link.md) - The spec asks for a privacy link in the footer of every page, but the 404 page has no footer; the plan narrowed it to the home and project pages.
- [A new public route would get the not-found page's stylesheet](prerender-unknown-route-stylesheet.md) - viewOf() in the prerender lists views by hand and falls back to NotFound.vue, so a public route it doesn't know is built with the wrong stylesheet and no error.
- [A position left by Back or Forward is lost by a later reload](scroll-position-lost-after-reload.md) - Scroll positions left by Back or Forward are kept in memory only, so after a later reload the next Back lands on an older position.
- [The site's address is repeated in the build's code](site-address-repeated-in-build.md) - build/prerender.ts and build/markdown.ts hold their own copy of the site's address, so changing SITE_URL alone would leave the sitemap and article links on the old one.
- [Task Manager's screenshot shows a task that names a person](task-manager-cover-names-a-person.md) - The screenshot used as Task Manager's cover and card preview shows a task that names a person, and the owner hasn't been asked whether to publish it.

<!-- GA-GENERATED:END -->
