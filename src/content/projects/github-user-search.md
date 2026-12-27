GitHub User Search is a single page with one text box. Type a GitHub user name and it shows that person's public profile: picture, name, email address if they share one, follower counts and a link to their blog. Anything missing from the profile is left out.

It was built as an interview task. The brief was one line long: create a UI to search for a GitHub user. The first commit is from the afternoon of 1 August 2020. The page, its tests and the final folder layout were all committed before three the next morning. It is written in React.

## Waiting for you to stop typing

There is no search button. The page looks things up as you type, which raises a question: when is a name finished? Asking GitHub after every letter would send eight requests for an eight-letter name, and seven of the answers would be useless.

So the app waits until 500 milliseconds have passed since the last key. A small custom hook, `useDebounce`, does this:

```js
useEffect(() => {
  const timeout = setTimeout(() => {
    setSavedData(data);
  }, delay);
  return () => clearTimeout(timeout);
}, [data]);
```

Each new letter cancels the previous timer and starts another. Only when a timer runs to the end does the name move on to the part that calls GitHub.

## Four things the page can show

A second hook, `useGithubUserFetch`, makes the request and reports what happened. From that, the page picks one of four views:

- **First visit:** a picture and an invitation to search. The hook skips its first run, so opening the page sends no request.
- **Loading:** a spinner, while the answer is on its way.
- **Found:** the profile.
- **Not found:** a different picture and a short message.

Before each request the hook clears the old profile and the old error, so a previous result never sits under a new name.

The not-found view also covers every other failure. The hook does keep GitHub's own error message, and has a separate one for a lost connection, but the page shows the same fixed text for both. If your network drops, you are told that no user was found.

## What the tests cover

Every component has a test file, and so do both hooks and the function that calls GitHub. The component tests draw each piece and look for what a person would see, such as the right picture in the empty view or the name and follower counts in a profile.

The hook tests are thinner. They check the values each hook starts with. They don't check that the wait lasts half a second, or that a finished request fills in the profile.

The test for the GitHub function calls the real service. If that call fails, the test passes anyway, so it can't warn you about a broken request.

## Where it stands

The page is live on GitHub Pages. After the weekend it was built, the repository has only two more commits, both from early 2021: a longer README, and better details for search engines and link previews.

Despite its name, it is closer to a lookup than a search. The text goes straight into the address of one GitHub profile, so you need the exact user name. Part of a name won't bring up a list of people to choose from, and a real name only works if it happens to be someone's user name too.

There is one more gap. A new request doesn't cancel the one before it. If an earlier answer arrives late, it can replace the profile you asked for last.
