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
    technologies: ['React', 'JavaScript', 'SCSS', 'CSS variables'],
    links: [
      { kind: 'docs', url: 'https://akaspanion.github.io/ui-neumorphism/' },
      { kind: 'npm', url: 'https://www.npmjs.com/package/ui-neumorphism' },
      { kind: 'source', url: 'https://github.com/AKAspanion/ui-neumorphism' },
    ],
    cover: {
      src: '/images/ss/neu.webp',
      alt: 'The UI Neumorphism documentation site, showing soft, raised components',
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
      alt: "The dinosaur hero of Dino's Adventure standing in a grassland level",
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
      alt: 'The Flashcards app showing a deck of study cards',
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
      'An installable to-do app with labels, a calendar and a reminder an hour before each task is due.',
    year: 2019,
    status: 'active',
    technologies: ['Vue', 'TypeScript', 'Vuetify', 'Firebase'],
    links: [
      { kind: 'live', url: 'https://todo.spanion.in' },
      { kind: 'source', url: 'https://github.com/AKAspanion/todo-pwa' },
    ],
    cover: {
      src: '/images/ss/task.webp',
      alt: 'The Task Manager app showing a list of tasks',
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
      'An Android weather app in Flutter that draws the sky as an animation and switches between four weather services.',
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
      alt: 'The Beautiful Weather app showing the current temperature over an animated sky',
      width: 1920,
      height: 1080,
    },
    published: '2026-12-23',
    updated: '2026-12-23',
  },
  {
    slug: 'splitify',
    name: 'Splitify',
    summary:
      'A web app for sharing group expenses that works out who owes whom and settles it in the fewest payments.',
    year: 2024,
    status: 'active',
    technologies: ['Next.js', 'React', 'TypeScript', 'Firebase'],
    links: [
      { kind: 'live', url: 'https://splitify.spanion.in' },
      { kind: 'source', url: 'https://github.com/AKAspanion/splitify' },
    ],
    cover: {
      src: '/images/ss/splitify.webp',
      alt: "The Splitify app showing a group's shared expenses",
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
const articles = import.meta.glob<string>('./content/projects/*.md', {
  import: 'default',
});

/** The article's HTML. */
export async function loadArticle(slug: string): Promise<string> {
  const load = articles[`./content/projects/${slug}.md`];
  if (!load) throw new Error(`No article for the project "${slug}"`);
  return load();
}
