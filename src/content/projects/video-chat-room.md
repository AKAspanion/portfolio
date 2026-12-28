Video Chat Room is a small group video call that runs in a web page. You open the site, type your name, and you are in a new room. Send the page's address to other people and they can join you there. There is nothing to install and no account to make.

It was inspired by Zoom and built in a few hours in July 2020, using Express, Socket.IO and PeerJS. It was tidied up in June 2023, when a second small service was added to the project.

## A room is just an address

There is no "create room" button. When you open the front page, the server makes up a long random identifier and sends you to the address that ends in it. That address is the room.

The server doesn't write the room down anywhere. Any address of that shape shows the same page, and the people who have the same one open are in the same call. The address is also the invitation, so sharing it is all it takes to bring someone in.

## What the server does, and what it doesn't

The server has a short job. It hands out the page, and then keeps a connection open to each browser for announcements. There are only two of those: someone has joined this room, and someone has left it.

The picture and sound never pass through that server. They travel between the browsers using WebRTC, the technology browsers have for live calls. Joining goes like this:

1. Your browser gets an identifier from a separate service, which helps browsers find each other.
2. It tells the server which room you are in, along with that identifier and your name.
3. The server passes this on to everyone already in the room.
4. Each of their browsers calls yours and sends its own video. Yours answers with your video.

When somebody closes the page, the server notices the lost connection and tells the others, whose browsers take that person's picture away.

## Mute and pause

Two buttons control what you send. One switches your sound off and on, the other your picture. Neither ends the call or asks the server for anything. The browser simply disables that part of your own stream, and since the same stream goes to everyone, one press covers the whole room.

Your button changes its icon to show the new state. The others aren't told, so nothing on their screens says that you have muted yourself.

Your own picture always plays without sound on your screen, so you don't hear yourself.

## Where it stands

The site is online, and its limits are those of a small experiment:

- **Every browser calls every other one.** With five people in a room, each sends its video four times and receives four more. That needs no expensive video server, but the work grows with each person who joins, so it suits a small group.
- **The first visit can be slow.** The free host puts the site to sleep when nobody is using it, and waking it can take most of a minute. On 27 December 2026 it took 39 seconds.
- **New visitors have to refresh once.** After you allow the camera and microphone for the first time, the page asks you to reload before the call starts.
- **It only does calls.** There is no text chat, screen sharing or recording.
