export interface ProjectImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ProjectLink {
  kind: 'live' | 'source' | 'play' | 'npm' | 'docs';
  url: string;
}

export interface ProjectPage {
  slug: string;
  name: string;
  summary: string;
  year: number;
  status: 'active' | 'maintained' | 'archived';
  technologies: string[];
  links: ProjectLink[];
  cover: ProjectImage;
  published: string;
  updated: string;
}

/** The projects with a page of their own, at /projects/<slug>. */
export const projectPages: ProjectPage[] = [
  {
    slug: 'ui-neumorphism',
    name: 'UI Neumorphism',
    summary:
      'A React library of more than 50 components in the soft, extruded neumorphic style, themed entirely with CSS variables.',
    year: 2020,
    status: 'maintained',
    technologies: ['React', 'JavaScript', 'CSS Modules', 'CSS variables'],
    links: [
      { kind: 'docs', url: 'https://akaspanion.github.io/ui-neumorphism/' },
      { kind: 'npm', url: 'https://www.npmjs.com/package/ui-neumorphism' },
      { kind: 'source', url: 'https://github.com/AKAspanion/ui-neumorphism' },
    ],
    cover: {
      src: '/images/ss/neu.webp',
      alt: 'A sample fitness app made with UI Neumorphism, in its light and dark themes',
      width: 1280,
      height: 1440,
    },
    published: '2026-12-23',
    updated: '2026-12-23',
  },
  {
    slug: 'dinos-adventure',
    name: "Dino's Adventure",
    summary:
      'A 2D platform game for the browser with 30 levels, five bosses, and worlds that players describe and an AI model designs.',
    year: 2021,
    status: 'active',
    technologies: ['JavaScript', 'HTML canvas', 'Firebase', 'Claude'],
    links: [
      { kind: 'live', url: 'https://dino.spanion.in' },
      { kind: 'source', url: 'https://github.com/AKAspanion/platformer-game' },
    ],
    cover: {
      src: '/images/ss/dino.webp',
      alt: "A grassland level in Dino's Adventure, with the green dinosaur, coins and enemies",
      width: 1920,
      height: 1080,
    },
    published: '2026-12-23',
    updated: '2026-12-23',
  },
  {
    slug: 'flashcards',
    name: 'Flashcards',
    summary:
      'A free study app that schedules each card with spaced repetition, works offline and is available in English and Hindi.',
    year: 2019,
    status: 'active',
    technologies: ['Vue', 'TypeScript', 'Vuetify', 'Firebase'],
    links: [
      { kind: 'live', url: 'https://flashcards.spanion.in' },
      { kind: 'source', url: 'https://github.com/AKAspanion/flash-cards' },
    ],
    cover: {
      src: '/images/ss/fc.webp',
      alt: 'An early version of Flashcards, with card sets on coloured tiles',
      width: 1920,
      height: 1080,
    },
    published: '2026-12-23',
    updated: '2026-12-23',
  },
  {
    slug: 'task-manager',
    name: 'Task Manager',
    summary:
      'An installable to-do app with labels, a calendar and reminders in the hour before a task is due.',
    year: 2019,
    status: 'active',
    technologies: ['Vue', 'TypeScript', 'Vuetify', 'Firebase'],
    links: [
      { kind: 'live', url: 'https://todo.spanion.in' },
      { kind: 'source', url: 'https://github.com/AKAspanion/todo-pwa' },
    ],
    cover: {
      src: '/images/ss/task.webp',
      alt: 'The Task Manager board, with coloured task cards under Todo and Done',
      width: 1920,
      height: 1080,
    },
    published: '2026-12-23',
    updated: '2026-12-23',
  },
  {
    slug: 'beautiful-weather',
    name: 'Beautiful Weather',
    summary:
      'An Android weather app in Flutter with animated icons, a home-screen widget and four weather services that stand in for each other.',
    year: 2020,
    status: 'maintained',
    technologies: ['Flutter', 'Dart', 'Kotlin'],
    links: [
      {
        kind: 'play',
        url: 'https://play.google.com/store/apps/details?id=in.spanion.weather',
      },
      { kind: 'source', url: 'https://github.com/AKAspanion/flutter-weather' },
    ],
    cover: {
      src: '/images/ss/weather.webp',
      alt: 'Beautiful Weather on two phones, one in the light theme and one in the dark',
      width: 1024,
      height: 500,
    },
    published: '2026-12-23',
    updated: '2026-12-23',
  },
  {
    slug: 'splitify',
    name: 'Splitify',
    summary:
      'A web app for sharing group expenses that works out who owes whom and turns the debts into a short list of payments.',
    year: 2024,
    status: 'active',
    technologies: ['Next.js', 'React', 'TypeScript', 'Firebase'],
    links: [
      { kind: 'live', url: 'https://splitify.spanion.in' },
      { kind: 'source', url: 'https://github.com/AKAspanion/splitify' },
    ],
    cover: {
      src: '/images/ss/splitify.webp',
      alt: 'The Splitify sign-in screen',
      width: 1920,
      height: 1080,
    },
    published: '2026-12-23',
    updated: '2026-12-23',
  },
  {
    slug: 'lens-n-light',
    name: 'Lens-n-Light',
    summary:
      "A photographer's portfolio site with a private admin page, where the owner adds and sorts the photos visitors see.",
    year: 2019,
    status: 'archived',
    technologies: ['Vue', 'Vuetify', 'Vuex', 'Firebase'],
    links: [
      { kind: 'live', url: 'https://lens-n-light.web.app/' },
      { kind: 'source', url: 'https://github.com/AKAspanion/lens-n-light' },
    ],
    cover: {
      src: '/images/ss/lnl.webp',
      alt: 'The Lens-n-Light photography site, with a grid of photos of buildings and bridges',
      width: 1920,
      height: 976,
    },
    published: '2026-12-27',
    updated: '2026-12-27',
  },
  {
    slug: 'video-chat-room',
    name: 'Video Chat Room',
    summary:
      'A browser video call with no sign-up: opening the site makes a room, and anyone with its address can join.',
    year: 2020,
    status: 'archived',
    technologies: ['Node', 'Express', 'Socket.IO', 'PeerJS'],
    links: [
      { kind: 'live', url: 'https://spanion-video-chat.onrender.com/' },
      { kind: 'source', url: 'https://github.com/AKAspanion/zoom-clone' },
    ],
    cover: {
      src: '/images/ss/chat.webp',
      alt: 'A call in the video chat room, with six video tiles from a dark room',
      width: 1920,
      height: 1080,
    },
    published: '2026-12-27',
    updated: '2026-12-27',
  },
  {
    slug: 'grocery-app',
    name: 'Grocery App Prototype',
    summary:
      'A React Native prototype of a grocery shop, from an animated welcome tour to the cart, running on made-up products.',
    year: 2020,
    status: 'archived',
    technologies: ['React Native', 'Expo', 'Redux Toolkit'],
    links: [
      {
        kind: 'source',
        url: 'https://github.com/AKAspanion/react-native-grocery',
      },
    ],
    cover: {
      src: '/images/ss/grocery.webp',
      alt: 'Five screens of the grocery app prototype: the welcome tour, the list of fruit and the cart',
      width: 1920,
      height: 1080,
    },
    published: '2026-12-27',
    updated: '2026-12-27',
  },
  {
    slug: 'snake-game',
    name: 'Snake Game',
    summary:
      'The classic snake game with its whole state in Redux, drawn as a grid of plain page elements.',
    year: 2019,
    status: 'archived',
    technologies: ['React', 'Redux'],
    links: [
      { kind: 'live', url: 'https://akaspanion.github.io/react-redux-snake/' },
      {
        kind: 'source',
        url: 'https://github.com/AKAspanion/react-redux-snake',
      },
    ],
    cover: {
      src: '/images/ss/snake.webp',
      alt: 'The snake game, with the snake, an apple and the score',
      width: 1920,
      height: 1080,
    },
    published: '2026-12-27',
    updated: '2026-12-27',
  },
  {
    slug: 'notes-app',
    name: 'Notes App',
    summary:
      'A small React app for dated notes, with search, sorting and one form that both adds and edits, built as an interview task.',
    year: 2020,
    status: 'archived',
    technologies: ['React', 'Redux', 'React Bootstrap'],
    links: [
      { kind: 'live', url: 'https://akaspanion.github.io/iarani-test/' },
      { kind: 'source', url: 'https://github.com/AKAspanion/iarani-test' },
    ],
    cover: {
      src: '/images/ss/note.webp',
      alt: 'The notes app, with its form and calendar beside a list that has no notes yet',
      width: 1920,
      height: 1080,
    },
    published: '2026-12-27',
    updated: '2026-12-27',
  },
  {
    slug: 'feature-phone',
    name: 'Feature Phone Clone',
    summary:
      'A button phone drawn in CSS for calling superheroes by typing their names on its number keys, though the server that answered is gone.',
    year: 2020,
    status: 'archived',
    technologies: ['React', 'CSS', 'Node', 'Express'],
    links: [
      {
        kind: 'live',
        url: 'https://akaspanion.github.io/ownerstown-test-app/',
      },
      {
        kind: 'source',
        url: 'https://github.com/AKAspanion/ownerstown-test-app',
      },
    ],
    cover: {
      src: '/images/ss/phone.webp',
      alt: 'The feature phone clone, with its screen and number keys',
      width: 1920,
      height: 1080,
    },
    published: '2026-12-27',
    updated: '2026-12-27',
  },
  {
    slug: 'github-user-search',
    name: 'GitHub User Search',
    summary:
      'A one-field React app that looks up a GitHub user as you type, waiting for a pause before it asks GitHub.',
    year: 2020,
    status: 'archived',
    technologies: ['React', 'GitHub API', 'Testing Library'],
    links: [
      { kind: 'live', url: 'https://akaspanion.github.io/achimo-test/' },
      { kind: 'source', url: 'https://github.com/AKAspanion/achimo-test' },
    ],
    cover: {
      src: '/images/ss/search.webp',
      alt: 'GitHub User Search before a search, with its empty search field',
      width: 1920,
      height: 1080,
    },
    published: '2026-12-27',
    updated: '2026-12-27',
  },
  {
    slug: 'dog-training-website',
    name: 'Dog Training Website',
    summary:
      "A three-page website for a dog trainer's new academy, written by hand in HTML, CSS and a little jQuery in 2017.",
    year: 2017,
    status: 'archived',
    technologies: ['HTML', 'CSS', 'jQuery'],
    links: [
      {
        kind: 'live',
        url: 'https://akaspanion.github.io/dog-training-academy-start-up/',
      },
      {
        kind: 'source',
        url: 'https://github.com/AKAspanion/dog-training-academy-start-up',
      },
    ],
    cover: {
      src: '/images/ss/paw.webp',
      alt: 'The home page of the dog training website, with a large photo of a dog on a lead',
      width: 1920,
      height: 982,
    },
    published: '2026-12-27',
    updated: '2026-12-27',
  },
];

export function findProject(slug: string): ProjectPage | undefined {
  return projectPages.find((page) => page.slug === slug);
}

// One chunk per article, fetched when its page is opened. build/markdown.ts
// turns each file into HTML, so the files hold the only HTML shown with v-html.
const articles = new Map(
  Object.entries(
    import.meta.glob<string>('./content/projects/*.md', { import: 'default' }),
  ),
);

/** The article's HTML. */
export async function loadArticle(slug: string): Promise<string> {
  const load = articles.get(`./content/projects/${slug}.md`);
  // The slug comes from the address, so only a loader from the map may run.
  if (typeof load !== 'function') {
    throw new Error(`No article for the project "${slug}"`);
  }
  return load();
}
