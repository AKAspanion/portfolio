Flashcards is a study app. You write a question on one side of a card and the answer on the other, group cards into sets, and review them until they stick. The app decides when each card should come back. It runs in the browser, installs on a phone, keeps working without a connection, and is available in English and Hindi. It is meant for anyone who wants to learn this way, not for one exam or profession.

The first commit is from the last day of 2019. The original was built over that winter with Vue and Vuetify and then left mostly alone for six years. In November 2026 it was rebuilt on current versions of the same tools, and most of what is described here was added then.

## Deciding when a card comes back

Reviewing every card every day is a waste of time. A card you know well can wait for weeks, while one you keep getting wrong should come back tomorrow. Spaced repetition is the idea of stretching the gap a little each time you remember.

After you flip a card you rate it Again, Hard, Good or Easy. The rating sets the date of the next review:

- A new card rated Good comes back after one day, then after three.
- From then on, the gap is multiplied by the card's own "ease", which starts at 2.5.
- Hard lowers the ease and stretches the gap only slightly. Easy raises it.
- Again starts the card over, and shows it once more before the session ends.

The home screen counts what is due today across all your sets and puts it into one queue. At most 20 new cards join that queue, so adding a large set doesn't bury you the next morning.

## Why an older algorithm

This method is a variant of SM-2, which dates from the 1980s. There is a newer option called FSRS, which predicts how likely you are to have forgotten each card.

The app uses SM-2 on purpose. It is simpler to test, because the same rating always gives the same date, and it needs no tuning for each person. The whole scheduler is one short function that takes a card's state, a rating and today's date. If FSRS ever turns out to be worth it, that one function can be replaced without touching the rest of the app. Of what people have saved, only the review data on each card would change.

## Showing text that strangers wrote

Cards can hold formatted text: bold, lists, code, links and pictures. Sets can also be shared through a public link. Together those two features create a risk, because opening a shared link puts someone else's text on your screen. If that text could carry a script, it would run as you.

So there is one rule in the code: card text becomes HTML in exactly one function, and every screen has to use it. The function works in two steps. The first turns the formatting into HTML and treats any HTML that the author typed as ordinary text. The second goes through the result with a list of what is allowed and drops everything else. Links must be full web or email addresses. Pictures must come from a secure address, and are loaded without telling the other site where you came from.

Copying a shared set into your own library is just as careful. The app doesn't copy the stored cards as they are. It builds new ones from the front and back text alone, so a stranger's set can't slip a false review history into yours.

## Studying without a connection

Sets are kept in a database inside the browser, so you can open, study and edit them on a train. A review counts as saved once it is on the device, and syncs when the connection returns. If the server later refuses a change, the app says so and reloads the real data instead of pretending all is well.

Signing out needed more thought than saving did. On a shared computer, the next person must not find your cards, so signing out deletes the local copy. But if some of your changes haven't been sent yet, deleting it would lose them. The app therefore waits for the changes to sync first. If that takes too long, it keeps you signed in and asks you to connect.

## Where it stands

Flashcards is live and in active development. You can import many cards at once, put them on shuffle, have them read aloud, and track your daily progress. A daily reminder can be added to your own calendar as a file, which means the app needs no server to send it.

There is one limit worth knowing. Each set is stored as a single document in the database, which can hold about a megabyte. A set that grows past 900,000 bytes is refused with a message asking you to split it, which is better than an error from the database halfway through a save.
