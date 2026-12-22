UI Neumorphism is a component library for React. It gives you more than 50 components, from buttons and cards to sliders, tabs, tables and carousels, all drawn in one style: neumorphism, where controls look as if they were pushed out of the page or pressed into it. It is published on npm under the MIT licence and has more than 600 stars on GitHub.

The first commit is from 11 May 2020, when neumorphism was a new trend in interface design. The card and button components were working a day later, and the documentation site followed that same week.

## How the style works

A neumorphic control has the same colour as the page behind it. What makes it visible is a pair of shadows: a dark one on one side and a light one on the other, as if a lamp were shining from the corner of the screen. Draw the same shadows on the inside edge instead and the control looks pressed in.

That means every component depends on three colours that have to agree with each other: the background, its darker shadow and its lighter shadow. If one is wrong, the effect falls apart. The library keeps these as CSS variables on the root of the page, with one set for the light theme and one for the dark theme:

- `--light-bg`, `--light-bg-dark-shadow` and `--light-bg-light-shadow`
- `--dark-bg`, `--dark-bg-dark-shadow` and `--dark-bg-light-shadow`
- `--primary`, with its own lighter and darker versions, for accents

## Theming without a theme provider

Because the colours are plain CSS variables, there is no theme object to pass around and no provider component to wrap an app in. You can change the variables in your own stylesheet, or call the function the library exports:

```js
import { overrideThemeVariables } from 'ui-neumorphism';

overrideThemeVariables({
  '--light-bg': '#E9B7B9',
  '--light-bg-dark-shadow': '#ba9294',
  '--light-bg-light-shadow': '#ffdcde',
});
```

The function is small. It finds the root element and sets each variable whose name starts with two dashes. The browser does the rest, and every component on the page changes at once, without React rendering anything again.

The cost is that the library can't check your choices. Nothing stops you from picking a background and two shadows that don't belong together, so the README gives a full example to start from.

## What React 19 broke

For its first six years the library used `ReactDOM.findDOMNode`. Given any component, that function returned the element it had drawn on the page. Several parts of the library needed exactly that. A tooltip has to measure the thing it points at. A helper that reports a component's size has to find the element to watch. The fade, grow and slide transitions have to know what they are animating.

React 19 removed the function. A component can no longer reach into another one and take its element. The other component has to offer it.

So version 2.0, released in November 2026, replaced one hidden lookup with an agreement that anyone can follow. Every component in the library now exposes its outermost element as `domNode`. When you hand your own component to one of the helpers or transitions, it needs to do one of three things: be a plain element, pass its `ref` on to one, or have a `domNode` property of its own.

```jsx
class Panel extends React.Component {
  domRef = React.createRef();

  get domNode() {
    return this.domRef.current;
  }

  render() {
    return <div ref={this.domRef}>...</div>;
  }
}
```

The lookup is exported too, as `getDOMNode()`, for people who build on top of the library. If no element can be found, the library logs a warning during development, so the cause is easy to trace.

## Changing everything while nothing changes

The upgrade touched nearly every component, because each one had to expose its element. It also replaced two lifecycle methods that React had dropped. But for someone using the library, the right result was that nothing looked different.

To check that, the new build was compared with the old one pixel by pixel: every page of the documentation, in light and dark, with the interactions included. A small set of tests now also draws the components with React 19, so the next break of this kind should show up early.

It was still released as a new major version, because it needs React 19 and asks more of the components you pass in.

## Where it stands

The library is maintained. Most of the changes in the years before the React 19 release were updates to the packages it depends on. The current version is 2.0.1, and the documentation shows each component with live examples and the code behind them.

Its components are still written as classes, the older of React's two styles. React 19 supports them, so moving to version 2.0 doesn't change how you use a button or a card.
