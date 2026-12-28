Feature Phone Clone is an old bar phone drawn on a web page, with a small screen and real-looking keys. Instead of calling people, it was made to call superheroes. You type a hero's name as numbers, the way names were once typed on a keypad, and the hero answers.

It was an interview task in two halves. The first was a page that looks like a number pad and uses it to send a superhero's code. The second was a small server that receives the code and returns the name. Both were built in July 2020, and each has its own repository.

## A phone made of CSS

The body of the phone is not a picture. The orange case, the dark screen surround, the speaker slot and the tiny microphone hole are all plain page elements shaped with CSS. The battery symbol is one rectangle cut into shape by a list of points. The clock beside it shows the time at which the screen was last drawn.

Each key is the same small component, given a number and its letters. A slanted gradient makes it look raised, and the gradient flips when you point at it, so the key seems to sink. The large square key in the middle is only for show. The keys around it make the call, delete the last digit, or clear the screen.

## Typing on a real keyboard

The phone also listens to the computer's keyboard:

- The number keys type digits.
- Space types a space, like the phone's # key.
- Enter makes the call, like the phone's ✱ key.
- Backspace removes the last digit, and Escape clears everything.

A key press takes the same path as a click on the phone, so the two behave alike. Letters and other keys are ignored.

## How digits become a hero

A call starts with 0 and a space, then the hero's code. HULK is 4855, because H is on the 4 key, U is on 8, and L and K are both on 5. Without the 0, the server rejects the code.

The server knows 16 names. It first turns each digit into all the letters on that key, so 4855 becomes GHI, TUV, JKL and JKL. Then it looks for names with as many letters as the code has digits, and checks that every letter of the name can be found in that pool.

The check doesn't look at the order of the letters. That makes it looser than a real keypad: 5584 finds HULK as well. It also means that one code can fit two names. The digits for FLASH match BLADE too, and the page shows only the first hero in the reply, which is FLASH.

While it waits, the phone shows a shaking handset and the word "Calling". A hero who is found appears as a picture with the word "ANSWERED".

## Where it stands

The phone is still online, and its keys and keyboard control work without the server. The calls no longer do. The published page still sends them to the server's original address, and when that was tried on 27 December 2026 it replied that no such app exists there. A call now ends in an error message, and no hero picks up.

The server's code is still public, so the matching can be read or run on your own computer.
