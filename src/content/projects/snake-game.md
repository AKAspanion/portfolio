Snake Game is the classic snake, playable in a browser tab. You steer a red head and its orange tail around a dark square board, eat the glowing apple, and grow by one piece each time. The game ends when you bite yourself.

It is made with React and Redux. Most of it was written over two days in April 2019, with a best score added that May and on-screen arrows in August 2020.

## The board is a list of cells

There is no canvas here. The board is 20 cells wide and 20 high, and each cell is an ordinary page element. On every redraw, the code works out what each cell is: the head, the apple, a piece of the tail or nothing. The answer picks its style.

The state of the game lives in Redux: the grid, the apple, the head, the tail as a list of positions, the direction of travel, and whether the game is over.

## One step at a time

The game moves in steps, 80 milliseconds apart. The first version waited 200, and the delay was cut twice after that. Each step runs in the same order:

1. Stop if the game is over.
2. Move the head one cell in the current direction.
3. If it has left the board, bring it back on the opposite side.
4. Put the old head position at the front of the tail.
5. If the head is on the apple, play a sound and place a new apple. If not, drop the last piece of the tail.
6. If the head is now on the tail, end the game.
7. Set a timer for the next step.

No piece of the snake ever moves along. A new one is added at the front and one is removed from the back, which looks the same as the whole body sliding forward. After an apple, the last piece stays.

## Walls that are doors

In the first version, hitting a wall ended the game. A day later that rule was gone. Now a snake that leaves on the right comes back on the left, and the same goes for top and bottom. Only your own tail can stop you, so the final message says "You bit yourself!!"

You can't turn straight back either. If the snake is moving left or right, only up and down have any effect.

## Finding room for the apple

The game goes through the grid, collects every cell that isn't part of the snake, and picks one from that list at random.

There is a small gap in this. The list is made before the tail has been updated, so the cell that the head has just left still counts as empty. An apple can land there, right behind the head. The very first apple is also placed without this check.

## Where it stands

The game is online and needs no account. Your best score is kept in the browser, so it stays on that device. It is saved when a game ends, so closing the tab halfway through loses that score.

At first the snake could only be steered from a keyboard. In August 2020, four arrows were added below the board. The arrows call the same function as the keys, so both follow the same rules. The code hasn't changed since then.

One limit shows up if you are quick. Two turns within a single step can point the head back into its own neck, which ends the game.
