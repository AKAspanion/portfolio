Beautiful Weather is an Android app that shows the weather with animated icons, a light and a dark theme, and a colour gradient that you choose. Behind the looks is an ordinary, useful weather app: the current conditions where you are or in any city, the next 48 hours, the days after that, and a widget for the home screen.

It was started in August 2020 as a way to learn Flutter, Google's toolkit for building apps, and Dart, the language it uses. Most of the first version was written in September of that year. The app then stayed in the Play Store with almost no changes until November 2026, when two problems had to be solved.

## When the forecast stopped

The app got its weather from OpenWeatherMap, through a service called One Call 2.5. That version was retired, and from then on every forecast in the published app failed to load. An app that depends on one free service is only as reliable as that service.

The fix was to stop depending on one. The app now knows four weather services: OpenWeatherMap, WeatherAPI.com, Tomorrow.io and MET Norway. It asks one, and if the answer is an error, is too slow or makes no sense, it asks the next.

Two small rules make this work well:

- The service that answered last time is asked first, so a normal refresh costs a single request.
- A service that has just failed goes to the back of the line for 15 minutes. It isn't dropped, because if all the others fail too, it is still worth a try.

Each service describes the weather in its own words and its own codes. The app translates them all into one set of codes, and writes its own description for each. That made it possible to offer the app in ten languages, including Arabic and Urdu, where the whole layout is mirrored to read from right to left.

## A new listing in the store

The second problem couldn't be repaired. Google Play accepts an update only if it is signed with the same key as the original. The key for the first listing had been lost, and that listing had never been enrolled in the scheme where Google keeps a copy. There was no way to send anyone an update again.

So the app was published a second time, under a new identity. People who installed the old one don't get the new versions unless they install the app again from its new page.

## Keeping an old animation library alive

The moving weather icons were made with a tool called Flare, and drawn by a library that has since been discontinued. Its successor, Rive, can't open the old files. Meanwhile Google Play was refusing updates from any app that didn't support recent versions of Android, and moving to a current version of Flutter meant that the old library no longer compiled.

The choice was to redraw every icon or to look after the library. The app now carries its own copy, patched so that it compiles and otherwise kept close to the original. The price is that new animated icons still have to be made in the old format.

## Moving pictures on the home screen

A home-screen widget on Android can't run Flutter, or most other code. The system draws it from a fixed set of simple parts, and an animation player isn't one of them.

A loading spinner is, however, and Android starts it spinning by itself. A spinner can also be given any series of pictures to cycle through. So each weather icon was recorded as frames, eight for every second, and the widget shows a "spinner" that happens to look like the weather.

That came to 678 pictures. Converting them to a smaller image format looked like an easy way to shrink the download, and the files did get smaller. But Android had already been compressing the originals while building the app, so the real saving was 0.13 megabytes. The change stayed, along with a note of what it had actually achieved.

The widget updates about once an hour, using the last place you looked at in the app. It doesn't follow you as you move. That would mean asking for your location in the background, and the app deliberately doesn't.

## Where it stands

The app is on Google Play and maintained, for Android only. The code for an iPhone version is in the repository, but it isn't released or looked after. There are no accounts and there is no server: your phone talks to the weather services directly. It is free, and shows a banner ad.
