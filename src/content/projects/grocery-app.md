Grocery App Prototype is a phone app design that you can tap through. It has a welcome tour, a list of fruit with a search box, a page for each item and a cart that adds up the total. It looks like a shop, but nothing is for sale: there is no real stock, payment or server behind it.

It is written in React Native with Expo. The project was created at the end of September 2020, and the screens were built over four days in the middle of October.

## A button that fills the screen

The first thing you see is a welcome tour in three steps, each with a picture, a title and a line of text. The only control is a round button with an arrow at the bottom.

Tapping it makes the button flip like a coin while it grows to ten times its size, so it covers the screen in its own colour. Halfway through, the button and the background swap colours. The circle then shrinks back as it finishes the turn. The first tap turns the page from light to purple, the second turns it back, and the third opens the shop.

The whole move takes 850 milliseconds and is driven by a single number that runs from zero to one. Rotation, size, sideways movement and both colours are worked out from that number. The arrow fades out early and returns near the end, turned round so that it still points forward.

## Pictures that travel between screens

On the home screen, items sit in two columns with a price, a weight and buttons to add or remove one. Tap a picture and it moves to its place on the item's page, instead of vanishing and appearing again. The rest of the screen fades in over 400 milliseconds.

This is called a shared-element transition, and a library handles the movement. Each picture is given a name made from the item's number, and the list, the item's page and the cart all use the same name. When two screens both hold a picture with that name, the library treats them as one and animates between the two positions.

## One cart for every screen

The cart is kept in Redux, a store that all the screens read from. It holds very little: the number of each item and how many of it you want. Names and prices are looked up when the cart opens.

Because every screen reads the same counts, the badge on the basket, the figure on each card and the total agree. The minus button stops at zero, and the bin removes an item completely.

## What is only pretend

The products are ten fruits written into a file in the app. The function that returns the list waits a quarter of a second before answering. Search waits for a pause in your typing, then matches any part of a name.

Some parts are there only for the look:

- There is a tab for vegetables, but no vegetables, so it shows the "No data found" screen.
- Every item has the same placeholder description.
- The "Place order" button does nothing when tapped.
- The cart is held in memory, so closing the app empties it.

## Where it stands

This is a prototype of a design, not a product. The app's code hasn't changed since October 2020, and the demo link in its README no longer opens. The code is public, along with a short recording of the app in use.
