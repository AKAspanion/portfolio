Dino's Adventure is a platform game that runs in the browser. You guide a small green dinosaur through pixel-art levels, collect coins, spit fire at enemies and fight a boss at the end of each world. It needs no download, works on phones as well as computers, and can be installed like an app.

It is written in plain JavaScript on an HTML canvas, without a game engine. The first version was made in early 2021. In November 2026 it grew from a handful of levels into a full game.

![The level select screen, with six Grasslands levels and their stars](/images/projects/dinos-adventure-levels.webp)

## Five worlds, thirty levels

There are five worlds: Grasslands, Iceland, Desert, Graveyard and Factory. Each has six levels, and the sixth is always a boss. King Pig charges and stomps. The Frost Slime rains icicles and splits when it is hurt. The Sand Chameleon vanishes and reappears behind you. The Bat Lord sends out rings of sound, and the Mecha Beetle has rockets, a floor laser and the longest health bar in the game.

Every boss attack gives a warning first: a tremble, a crouch, a mark on the ground or a red line.

![The Mecha Beetle boss fight in the Factory world](/images/projects/dinos-adventure-boss.webp)

## Levels that prove they can be finished

Only five of the thirty levels were made by hand: the first three in Grasslands and the first two in Iceland. A generator makes the rest. The same generator builds the daily challenge, which gives everyone the same five levels each day, and an endless mode that keeps going and gets harder.

The danger with generated levels is obvious. Sooner or later one of them has a gap that is too wide or a coin that nobody can reach. So the generator doesn't trust itself. Before a level is used, it is checked with the player's own jump.

The check runs the game's movement numbers frame by frame: the push at take-off, gravity, running speed and drag. From that it learns how far the dinosaur can travel before it falls below a given height. It then takes away 15 per cent as a safety margin, so no level depends on a perfect jump.

With that distance known, a level becomes a map of places to stand, joined wherever one can be reached from another. Starting at the entrance, the check follows every link and asks:

- Can you get from the entrance to the exit, and back again?
- Can you stand on every floating platform?
- Can you reach every coin and every power-up?

If any answer is no, the level is thrown away and the generator tries again from a new starting number.

## Worlds made from a sentence

The most unusual part of the game is the world creator. You describe a place in your own words, and the game builds a world from it: six levels, tiles, a backdrop, new enemies, a boss with its own set of moves, and music.

It would be natural to assume that an AI model draws all of that. It doesn't. The model, Claude, runs on a server and writes only a short specification: a palette, the kind of ground, what grows there, what the creatures look like, which moves the boss has, and the mood of the music. Most of its choices come from fixed lists that the game already understands.

Everything else happens on the player's own device. The game paints the creatures into pixel buffers, synthesises the music and sounds, and builds the levels with the same generator and the same reachability check as the main game. All the randomness starts from one shared number, so every player who opens the world sees exactly the same one.

This has three useful effects. A complete world is only a few kilobytes of text, so sharing one is cheap. A generated world can't be impossible to finish, because it goes through the same check as any other. And when the model can't be reached, the game falls back to a simpler designer that looks for keywords in the description, so the feature still does something sensible.

Because the text comes from outside, the server checks each world again before publishing it, using the same code that the game uses to read one.

## Keeping it fast

The parts that need a server, such as signing in, shared worlds and leaderboards, are loaded only when a player opens them, or if they have signed in before. The game itself starts without them, and the story can be played with no account.

Automated tests cover combat, bosses, the generator and every story level. One of them plays each level with random button presses.

## Where it stands

The game is live and still being worked on. The latest changes joined the levels of each world into one continuous run that scrolls up to its boss, made Iceland's floor slippery, and gave the dinosaur a wall slide. The main game, the daily challenge and endless mode are free. Creating a world is a premium feature, because each one uses the AI model.
