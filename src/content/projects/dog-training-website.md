This is a small website for a dog trainer who was starting an academy. It tells dog owners what the training is like, who does it and how to get in touch. It was put on GitHub in May 2017.

It is made of plain HTML, CSS and a little JavaScript with jQuery. There is no framework and no build step: the files in the repository are the files the browser gets.

## Three pages, three jobs

- **Home** makes the case for the training. It opens with a slideshow of four photos, then describes the service, gives owners advice on what to expect, and ends with words from clients and a map.
- **About** introduces the trainer, with a short biography and a portrait.
- **Contact** has a larger map with a "Get In Touch" form beside it.

The slideshow moves on every two seconds. If you press one of its arrows, it holds the photo you chose for longer before it starts moving again.

The dog theme runs through the details. The mouse pointer is a paw print, and the loading screen has a wobbling bone.

## The loading screen and the menu

Every page starts behind a white loading screen. Once the browser reports that the page and its pictures have loaded, three timers take the screen away. After half a second the bone drops out of view, after a full second the white panel slides up, and half a second later it is removed.

jQuery does very little here. It changes a few styles at the right moment, and CSS transitions do the moving.

The menu button works the same way. On narrow screens a click adds a class to the menu, which slides down from the top while the button turns on its side. Another click, or any scrolling, puts it away.

## Fitting smaller screens

The stylesheet for the home page changes the layout at three widths:

- **900 pixels and below:** the links in the header disappear and the menu button takes their place.
- **700 pixels and below:** photos and text that sat side by side are stacked. The client quotes and the map, which slide in from the edges on a wide screen, stay still.
- **580 pixels and below:** the title gets smaller and the slideshow gets shorter.

## The form that can't send

The contact form was written for a server that runs PHP. Its script was meant to save each message in a database, then email a thank-you to the visitor and a notice to the trainer.

The site is now on GitHub Pages, which doesn't run PHP. You can still fill in the form, but nothing is there to process it, so the message never reaches the trainer. To work again, it would need a host with PHP or a separate form service.

## Where it stands

The site is still online. Apart from its README, nothing has changed since the files were uploaded, and some of its limits show:

- The home page has a link to a blog that isn't there. The other two pages have the same link switched off.
- The four slideshow photos come to about 2.5 MB, and the loading screen waits for all of them.
- The pages ask phones not to let visitors zoom in, which makes small text harder to read.
- Each page has its own copy of the header, menu, footer and stylesheet, so a change to any of them has to be made three times.
