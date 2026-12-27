// The project articles, apart from their list in projects.ts, which the blog's
// function also imports: only Vite provides import.meta.glob.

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
