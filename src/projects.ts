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
