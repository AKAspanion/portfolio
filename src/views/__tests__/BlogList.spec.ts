import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { RouterView } from 'vue-router';

import type { Post, PostCursor, PostPage } from '@/posts';
import { useUiStore } from '@/stores/ui';
import { mountWithApp } from '@/test/mount';
import { pageShown, whenPageShown } from '@/util/pageSwap';
import { FEED_URL, listHead } from '@/util/seo';

import BlogList from '../BlogList.vue';

const listPublished = vi.hoisted(() =>
  vi.fn<(opts?: { tag?: string; after?: PostCursor }) => Promise<PostPage>>(),
);
vi.mock('@/posts', () => ({ listPublished, getPublishedBySlug: vi.fn() }));
const configured = vi.hoisted(() => vi.fn<() => boolean>());
vi.mock('@/plugins/firebase', () => ({ blogConfigured: configured }));
const ads = vi.hoisted(() => ({
  loadAds: vi.fn(),
  adsLoaded: vi.fn(() => false),
  reloadIfAdsLoaded: vi.fn(),
}));
vi.mock('@/util/ads', () => ads);

const post = (n: number, more: Partial<Post> = {}): Post => ({
  id: `id${n}`,
  title: `Post ${n}`,
  slug: `post-${n}`,
  excerpt: `Excerpt ${n}`,
  seoTitle: '',
  seoDescription: '',
  cover: {
    url: `https://img.example/${n}.webp`,
    path: `blog/id${n}/a.webp`,
    alt: `Cover ${n}`,
    width: 1200,
    height: 800,
  },
  tags: ['travel', 'food'],
  lang: 'en',
  content: { type: 'doc', content: [] },
  status: 'published',
  readingMinutes: 3,
  createdAt: new Date('2026-11-01T12:00:00.000Z'),
  updatedAt: new Date('2026-11-01T12:00:00.000Z'),
  publishedAt: new Date('2026-11-01T12:00:00.000Z'),
  ...more,
});
const posts = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => post(from + i));
const cursor = { id: 'cursor' } as unknown as PostCursor;

const head = (selector: string, name = 'content') =>
  document.head.querySelector(selector)?.getAttribute(name) ?? null;
const robots = () => head('meta[name="robots"]');
const jsonLd = () =>
  [...document.head.querySelectorAll('script[type="application/ld+json"]')].map(
    (el) => JSON.parse(el.textContent) as Record<string, unknown>,
  );

async function open(path = '/blog') {
  const mounted = await mountWithApp(BlogList, {}, path);
  await flushPromises();
  return mounted;
}
/** The whole app's view, to move between pages. */
async function openApp(path = '/blog') {
  const App = defineComponent({ render: () => h(RouterView) });
  const mounted = await mountWithApp(App, {}, path);
  await flushPromises();
  return mounted;
}
async function wholePageShown() {
  let shown = false;
  void whenPageShown({ whole: true }).then(() => (shown = true));
  await flushPromises();
  return shown;
}
type Wrapper = Awaited<ReturnType<typeof open>>['wrapper'];
const cards = (wrapper: Wrapper) => wrapper.findAll('.post-card');
const button = (wrapper: Wrapper, text: string) =>
  wrapper.findAll('button').find((b) => b.text() === text);

beforeEach(() => {
  configured.mockReturnValue(true);
  listPublished.mockResolvedValue({ posts: posts(1, 2), cursor: null });
  pageShown();
  document.title = 'Before';
  // jsdom has no scrolling, and says so each time the router asks for it.
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  listPublished.mockReset();
  vi.restoreAllMocks();
  document.head.innerHTML = '';
  document.title = '';
  document.body.innerHTML = '';
});

describe('BlogList', () => {
  it('says the blog is unavailable without a configuration', async () => {
    configured.mockReturnValue(false);
    const { wrapper } = await open();
    expect(wrapper.text()).toContain("The blog isn't available right now");
    expect(listPublished).not.toHaveBeenCalled();
    expect(ads.loadAds).not.toHaveBeenCalled();
    expect(await wholePageShown()).toBe(true);
    wrapper.unmount();
  });

  it('shows skeletons, then cards, then more on Load more', async () => {
    let finish!: (page: PostPage) => void;
    listPublished.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const { wrapper } = await open();
    expect(wrapper.findAll('.post-skeleton').length).toBeGreaterThan(0);
    expect(cards(wrapper)).toHaveLength(0);
    expect(await wholePageShown()).toBe(false);
    expect(ads.loadAds).not.toHaveBeenCalled();

    finish({ posts: posts(1, 10), cursor });
    expect(await wholePageShown()).toBe(true);
    expect(cards(wrapper)).toHaveLength(10);
    expect(wrapper.findAll('.post-skeleton')).toHaveLength(0);

    listPublished.mockResolvedValueOnce({
      posts: posts(11, 2),
      cursor: null,
    });
    await button(wrapper, 'Load more')?.trigger('click');
    await flushPromises();
    expect(listPublished).toHaveBeenLastCalledWith(
      expect.objectContaining({ after: cursor }),
    );
    expect(cards(wrapper)).toHaveLength(12);
    expect(cards(wrapper)[11]?.text()).toContain('Post 12');
    expect(button(wrapper, 'Load more')).toBeUndefined();
    expect(ads.loadAds).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('asks once for a page however often Load more is clicked', async () => {
    listPublished.mockResolvedValueOnce({ posts: posts(1, 10), cursor });
    const { wrapper } = await open();
    listPublished.mockReturnValue(new Promise(() => {}));
    const more = button(wrapper, 'Load more');
    void more?.trigger('click');
    await more?.trigger('click');
    expect(listPublished).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  });

  it('makes each card one link to its post, with all it shows', async () => {
    const { wrapper } = await open();
    const card = cards(wrapper)[0];
    expect(card?.findAll('a[href="/blog/post-1"]')).toHaveLength(1);
    const image = card?.find('img');
    expect(image?.attributes()).toMatchObject({
      src: 'https://img.example/1.webp',
      alt: 'Cover 1',
      width: '1200',
      height: '800',
    });
    const text = card?.text() ?? '';
    for (const part of [
      'Post 1',
      '1 November 2026',
      '3 min read',
      'English',
      'Excerpt 1',
    ]) {
      expect(text).toContain(part);
    }
    expect(card?.find('a[href="/blog?tag=travel"]').text()).toContain('travel');
    expect(card?.find('a[href="/blog?tag=food"]').exists()).toBe(true);
    expect(card?.find('[lang="en"]').text()).toContain('Post 1');
    wrapper.unmount();
  });

  it('shows a card without a cover', async () => {
    listPublished.mockResolvedValue({
      posts: [post(1, { cover: null, lang: 'hi' })],
      cursor: null,
    });
    const { wrapper } = await open();
    expect(wrapper.find('img').exists()).toBe(false);
    expect(cards(wrapper)[0]?.text()).toContain('Hindi');
    wrapper.unmount();
  });

  it('ends with the site footer and shows the page controls', async () => {
    const { wrapper } = await open();
    expect(wrapper.find('footer a[href="/privacy"]').exists()).toBe(true);
    expect(useUiStore().loaded).toBe(true);
    wrapper.unmount();
  });

  it('filters by the tag in the address', async () => {
    const { wrapper } = await open('/blog?tag=travel');
    expect(listPublished).toHaveBeenCalledWith({ tag: 'travel' });
    expect(wrapper.text()).toContain('Posts tagged travel');
    const clear = wrapper.find('a[href="/blog"]');
    expect(clear.text()).toBe('Show all posts');
    wrapper.unmount();
  });

  it('shows a hostile tag only as text', async () => {
    const tag = '<img src=x onerror=alert(1)>';
    listPublished.mockResolvedValue({ posts: [], cursor: null });
    const { wrapper } = await open(`/blog?tag=${encodeURIComponent(tag)}`);
    expect(listPublished).toHaveBeenCalledWith({ tag });
    expect(wrapper.text()).toContain(`Posts tagged ${tag}`);
    expect(wrapper.find('img').exists()).toBe(false);
    wrapper.unmount();
  });

  it('treats an empty tag as none', async () => {
    const { wrapper } = await open('/blog?tag=');
    expect(listPublished).toHaveBeenCalledWith({ tag: undefined });
    expect(robots()).toBeNull();
    expect(wrapper.text()).not.toContain('Posts tagged');
    wrapper.unmount();
  });

  it('says there are no posts, requests no ads and drops loaded ones', async () => {
    listPublished.mockResolvedValue({ posts: [], cursor: null });
    const { wrapper } = await open();
    expect(wrapper.text()).toContain('No posts yet');
    expect(ads.loadAds).not.toHaveBeenCalled();
    expect(ads.reloadIfAdsLoaded).toHaveBeenCalledOnce();
    expect(jsonLd()).toEqual([]);
    wrapper.unmount();
  });

  it('requests ads once, after a card is on screen', async () => {
    let shown = 0;
    let finish!: (page: PostPage) => void;
    listPublished.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const { wrapper } = await open();
    ads.loadAds.mockImplementationOnce(() => {
      shown = cards(wrapper).length;
    });
    finish({ posts: posts(1, 2), cursor: null });
    await flushPromises();
    expect(ads.loadAds).toHaveBeenCalledOnce();
    expect(shown).toBe(2);
    expect(ads.reloadIfAdsLoaded).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('requests nothing for posts that arrive after the visitor left', async () => {
    let finish!: (page: PostPage) => void;
    listPublished.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const { wrapper, router } = await open();
    await router.push('/privacy');
    finish({ posts: [], cursor: null });
    await flushPromises();
    expect(ads.loadAds).not.toHaveBeenCalled();
    expect(ads.reloadIfAdsLoaded).not.toHaveBeenCalled();
    wrapper.unmount();
    expect(await wholePageShown()).toBe(true);
  });

  it('describes itself in the head, with the posts once they are in', async () => {
    let finish!: (page: PostPage) => void;
    listPublished.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const { wrapper } = await open();
    expect(document.title).toBe(listHead({}).title);
    expect(head('link[rel="canonical"]', 'href')).toBe(
      'https://spanion.in/blog',
    );
    expect(head('link[type="application/rss+xml"]', 'href')).toBe(FEED_URL);
    expect(robots()).toBeNull();
    expect(jsonLd()).toEqual([]);

    finish({ posts: posts(1, 2), cursor: null });
    await flushPromises();
    expect(jsonLd().map((entry) => entry['@type'])).toEqual([
      'Blog',
      'BreadcrumbList',
    ]);
    wrapper.unmount();
    expect(document.title).toBe('Before');
    expect(head('link[rel="canonical"]', 'href')).toBeNull();
    expect(jsonLd()).toEqual([]);
  });

  it('is noindex only while filtering, and starts the new filter afresh', async () => {
    document.title = 'Before';
    const { wrapper, router } = await open();
    await router.push('/blog?tag=food');
    await flushPromises();
    expect(listPublished).toHaveBeenLastCalledWith({ tag: 'food' });
    expect(robots()).toBe('noindex, follow');
    expect(jsonLd()).toHaveLength(2);
    await router.push('/blog');
    await flushPromises();
    expect(robots()).toBeNull();
    // The unfiltered posts are still there.
    expect(listPublished).toHaveBeenCalledTimes(2);
    expect(ads.loadAds).toHaveBeenCalledOnce();
    wrapper.unmount();
    expect(document.title).toBe('Before');
  });

  it('ignores posts of a filter the visitor has left', async () => {
    let finish!: (page: PostPage) => void;
    listPublished.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const { wrapper, router } = await open('/blog?tag=food');
    await router.push('/blog');
    await flushPromises();
    finish({ posts: [post(9)], cursor: null });
    await flushPromises();
    expect(wrapper.text()).not.toContain('Post 9');
    expect(cards(wrapper)).toHaveLength(2);
    expect(await wholePageShown()).toBe(true);
    wrapper.unmount();
  });

  it('says so when loading fails, logs the code and tries again', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    listPublished.mockRejectedValueOnce(
      Object.assign(new Error('secret detail'), { code: 'unavailable' }),
    );
    const { wrapper } = await open();
    expect(wrapper.find('[role="alert"]').text()).toContain(
      "Couldn't load posts",
    );
    expect(error.mock.calls).toEqual([['unavailable']]);
    expect(ads.loadAds).not.toHaveBeenCalled();
    expect(await wholePageShown()).toBe(true);

    await button(wrapper, 'Try again')?.trigger('click');
    await flushPromises();
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(cards(wrapper)).toHaveLength(2);
    wrapper.unmount();
  });

  it('keeps the cards when loading more fails, and tries that page again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    listPublished.mockResolvedValueOnce({ posts: posts(1, 10), cursor });
    const { wrapper } = await open();
    listPublished.mockRejectedValueOnce(new Error('offline'));
    await button(wrapper, 'Load more')?.trigger('click');
    await flushPromises();
    expect(cards(wrapper)).toHaveLength(10);
    await button(wrapper, 'Try again')?.trigger('click');
    await flushPromises();
    expect(listPublished).toHaveBeenLastCalledWith(
      expect.objectContaining({ after: cursor }),
    );
    expect(cards(wrapper)).toHaveLength(12);
    wrapper.unmount();
  });

  it('keeps the loaded pages for Back from a post', async () => {
    listPublished.mockResolvedValueOnce({ posts: posts(1, 10), cursor });
    const { wrapper, router } = await openApp();
    listPublished.mockResolvedValueOnce({ posts: posts(11, 2), cursor: null });
    await button(wrapper, 'Load more')?.trigger('click');
    await flushPromises();
    await router.push('/privacy');
    await flushPromises();
    router.back();
    await flushPromises();
    await vi.waitFor(() => expect(cards(wrapper)).toHaveLength(12));
    expect(listPublished).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  });
});

describe('BlogList with ads already loaded and no post to show', () => {
  beforeEach(() => {
    ads.adsLoaded.mockReturnValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    ads.adsLoaded.mockReturnValue(false);
    ads.reloadIfAdsLoaded.mockReset();
  });

  it('reloads when the blog is not configured', async () => {
    configured.mockReturnValue(false);
    const { wrapper } = await open();
    expect(ads.reloadIfAdsLoaded).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('reloads when the first load fails', async () => {
    listPublished.mockRejectedValue(new Error('offline'));
    const { wrapper } = await open();
    expect(ads.reloadIfAdsLoaded).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('reloads when there are no posts', async () => {
    listPublished.mockResolvedValue({ posts: [], cursor: null });
    const { wrapper } = await open();
    expect(ads.reloadIfAdsLoaded).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('does not reload when loading more fails under the cards', async () => {
    listPublished.mockResolvedValueOnce({ posts: posts(1, 10), cursor });
    const { wrapper } = await open();
    listPublished.mockRejectedValueOnce(new Error('offline'));
    await button(wrapper, 'Load more')?.trigger('click');
    await flushPromises();
    expect(cards(wrapper)).toHaveLength(10);
    expect(ads.reloadIfAdsLoaded).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('cannot loop: no reload for a second failure after the fresh load', async () => {
    const reload = vi.fn();
    ads.reloadIfAdsLoaded.mockImplementation(() => {
      if (ads.adsLoaded()) reload();
    });
    listPublished.mockRejectedValue(new Error('offline'));
    const { wrapper } = await open();
    expect(reload).toHaveBeenCalledOnce();

    ads.adsLoaded.mockReturnValue(false);
    await button(wrapper, 'Try again')?.trigger('click');
    await flushPromises();
    expect(listPublished).toHaveBeenCalledTimes(2);
    expect(reload).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('does not reload for a failure after the visitor left', async () => {
    let fail!: (error: Error) => void;
    listPublished.mockReturnValueOnce(new Promise((_, r) => (fail = r)));
    const { wrapper, router } = await open();
    await router.push('/privacy');
    fail(new Error('offline'));
    await flushPromises();
    expect(ads.reloadIfAdsLoaded).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
