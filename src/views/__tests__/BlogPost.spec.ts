import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Post } from '@/posts';
import { useUiStore } from '@/stores/ui';
import { mountWithApp } from '@/test/mount';
import { pageShown, whenPageShown } from '@/util/pageSwap';
import { jsonForScript, postHead, toEmbedded } from '@/util/seo';

import BlogPost from '../BlogPost.vue';

const getPublishedBySlug = vi.hoisted(() =>
  vi.fn<(slug: string) => Promise<Post | null>>(),
);
vi.mock('@/posts', () => ({ getPublishedBySlug, listPublished: vi.fn() }));
const configured = vi.hoisted(() => vi.fn<() => boolean>());
vi.mock('@/plugins/firebase', () => ({ blogConfigured: configured }));
const ads = vi.hoisted(() => ({
  loadAds: vi.fn(),
  adsLoaded: vi.fn(() => false),
  reloadIfAdsLoaded: vi.fn(),
}));
vi.mock('@/util/ads', () => ads);

const post = (more: Partial<Post> = {}): Post => ({
  id: 'p1',
  title: 'A week in Goa',
  slug: 'goa',
  excerpt: 'Sea and sand.',
  seoTitle: '',
  seoDescription: '',
  cover: {
    url: 'https://img.example/goa.webp',
    path: 'blog/p1/a.webp',
    alt: 'The beach',
    width: 1200,
    height: 800,
  },
  tags: ['travel'],
  lang: 'hi',
  content: {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Body text.' }] },
      {
        type: 'codeBlock',
        attrs: { language: 'js' },
        content: [{ type: 'text', text: 'const a = 1;' }],
      },
      {
        type: 'figure',
        attrs: {
          src: 'https://img.example/b.webp',
          alt: 'Boat',
          caption: 'A boat',
          width: 800,
          height: 600,
        },
      },
    ],
  },
  status: 'published',
  readingMinutes: 4,
  createdAt: new Date('2026-11-01T12:00:00.000Z'),
  updatedAt: new Date('2026-11-02T12:00:00.000Z'),
  publishedAt: new Date('2026-11-01T12:00:00.000Z'),
  ...more,
});

const head = (selector: string, name = 'content') =>
  document.head.querySelector(selector)?.getAttribute(name) ?? null;
const canonical = () => head('link[rel="canonical"]', 'href');
const robots = () => head('meta[name="robots"]');

async function open(path = '/blog/goa') {
  const mounted = await mountWithApp(BlogPost, {}, path);
  await flushPromises();
  return mounted;
}
type Wrapper = Awaited<ReturnType<typeof open>>['wrapper'];
const button = (wrapper: Wrapper, text: string) =>
  wrapper.findAll('button').find((b) => b.text() === text);
async function wholePageShown() {
  let shown = false;
  void whenPageShown({ whole: true }).then(() => (shown = true));
  await flushPromises();
  return shown;
}
/** Vuetify reads the real one as it mounts, so stub only after. */
const stubNavigator = (value: object) => vi.stubGlobal('navigator', value);

function embed(text: string) {
  const script = document.createElement('script');
  script.id = 'post-data';
  script.type = 'application/json';
  script.textContent = text;
  document.body.append(script);
}

beforeEach(() => {
  configured.mockReturnValue(true);
  getPublishedBySlug.mockImplementation((slug) =>
    Promise.resolve(post({ slug })),
  );
  pageShown();
  // jsdom has no scrolling, and says so each time the router asks for it.
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  document.head.innerHTML =
    '<link rel="canonical" href="https://spanion.in/" />';
  document.title = 'Before';
});

afterEach(() => {
  vi.clearAllMocks();
  getPublishedBySlug.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.head.innerHTML = '';
  document.title = '';
  document.body.innerHTML = '';
});

describe('BlogPost', () => {
  it('says the blog is unavailable without a configuration', async () => {
    configured.mockReturnValue(false);
    const { wrapper } = await open();
    expect(wrapper.text()).toContain("The blog isn't available right now");
    expect(getPublishedBySlug).not.toHaveBeenCalled();
    expect(ads.loadAds).not.toHaveBeenCalled();
    expect(canonical()).not.toBe('https://spanion.in/');
    expect(await wholePageShown()).toBe(true);
    wrapper.unmount();
  });

  it('shows the post', async () => {
    const { wrapper } = await open();
    expect(getPublishedBySlug).toHaveBeenCalledWith('goa');
    expect(wrapper.find('h1').text()).toBe('A week in Goa');
    const text = wrapper.text();
    expect(text).toContain('1 November 2026');
    expect(text).toContain('4 min read');
    expect(text).not.toContain('Updated');
    expect(wrapper.find('a[href="/blog?tag=travel"]').text()).toContain(
      'travel',
    );
    expect(wrapper.find('a[href="/blog"]').text()).toContain('Back to blog');
    const cover = wrapper.find('img');
    expect(cover.attributes()).toMatchObject({
      src: 'https://img.example/goa.webp',
      alt: 'The beach',
      width: '1200',
      height: '800',
      fetchpriority: 'high',
    });
    const article = wrapper.find('article[lang="hi"]');
    expect(article.find('p').text()).toBe('Body text.');
    expect(article.find('pre .hljs-keyword').text()).toBe('const');
    expect(article.find('pre').attributes('tabindex')).toBe('0');
    expect(article.find('figure img').attributes()).toMatchObject({
      width: '800',
      height: '600',
      loading: 'lazy',
    });
    expect(article.find('figcaption').text()).toBe('A boat');
    expect(wrapper.find('footer a[href="/privacy"]').exists()).toBe(true);
    expect(useUiStore().loaded).toBe(true);
    wrapper.unmount();
  });

  it.each([
    ['2026-11-02T12:00:00.000Z', false],
    ['2026-11-02T12:00:00.001Z', true],
  ])('shows Updated only past a day: %s', async (updated, shown) => {
    getPublishedBySlug.mockResolvedValue(
      post({ updatedAt: new Date(updated) }),
    );
    const { wrapper } = await open();
    expect(wrapper.text().includes('Updated 2 November 2026')).toBe(shown);
    wrapper.unmount();
  });

  it('requests ads once the body has rendered, holding the page until then', async () => {
    let finish!: (p: Post) => void;
    getPublishedBySlug.mockReturnValue(new Promise((r) => (finish = r)));
    const { wrapper } = await open();
    expect(await wholePageShown()).toBe(false);
    expect(ads.loadAds).not.toHaveBeenCalled();
    let rendered = '';
    ads.loadAds.mockImplementationOnce(() => {
      rendered = wrapper.find('article p').text();
    });
    finish(post());
    expect(await wholePageShown()).toBe(true);
    expect(ads.loadAds).toHaveBeenCalledOnce();
    expect(rendered).toBe('Body text.');
    wrapper.unmount();
  });

  it('sets the post head once shown, and restores the old one', async () => {
    let finish!: (p: Post) => void;
    getPublishedBySlug.mockReturnValue(new Promise((r) => (finish = r)));
    const { wrapper } = await open();
    expect(canonical()).not.toBe('https://spanion.in/');
    finish(post());
    await flushPromises();
    expect(document.title).toBe(postHead(post()).title);
    expect(canonical()).toBe('https://spanion.in/blog/goa');
    expect(head('meta[property="og:type"]')).toBe('article');
    expect(robots()).toBeNull();
    wrapper.unmount();
    expect(document.title).toBe('Before');
    expect(canonical()).toBe('https://spanion.in/');
    expect(document.head.querySelectorAll('meta, script')).toHaveLength(0);
  });

  it('shows the not-found page for a missing post, without ads', async () => {
    getPublishedBySlug.mockResolvedValue(null);
    const { wrapper } = await open();
    expect(wrapper.text()).toContain('404');
    expect(wrapper.text()).toContain("This page doesn't exist.");
    expect(robots()).toBe('noindex');
    expect(canonical()).toBeNull();
    expect(ads.loadAds).not.toHaveBeenCalled();
    expect(ads.reloadIfAdsLoaded).toHaveBeenCalledOnce();
    expect(await wholePageShown()).toBe(true);
    wrapper.unmount();
    expect(document.title).toBe('Before');
    expect(canonical()).toBe('https://spanion.in/');
    expect(document.head.querySelectorAll('link')).toHaveLength(1);
    expect(robots()).toBeNull();
  });

  it('moves from a missing post to a real one with a clean head', async () => {
    getPublishedBySlug.mockResolvedValueOnce(null);
    const { wrapper, router } = await open('/blog/nope');
    await router.push('/blog/goa');
    await flushPromises();
    expect(wrapper.find('h1').text()).toBe('A week in Goa');
    expect(canonical()).toBe('https://spanion.in/blog/goa');
    expect(robots()).toBeNull();
    expect(
      document.head.querySelectorAll('link[rel="canonical"]'),
    ).toHaveLength(1);
    wrapper.unmount();
    expect(canonical()).toBe('https://spanion.in/');
    expect(document.head.querySelectorAll('link')).toHaveLength(1);
  });

  it('says so when the post fails to load, and tries again', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    getPublishedBySlug.mockRejectedValueOnce(
      Object.assign(new Error('secret'), { code: 'unavailable' }),
    );
    const { wrapper } = await open();
    expect(wrapper.find('[role="alert"]').text()).toContain(
      "Couldn't load posts",
    );
    expect(error.mock.calls).toEqual([['unavailable']]);
    expect(canonical()).not.toBe('https://spanion.in/');
    expect(ads.loadAds).not.toHaveBeenCalled();
    expect(await wholePageShown()).toBe(true);
    await button(wrapper, 'Try again')?.trigger('click');
    await flushPromises();
    expect(wrapper.find('h1').text()).toBe('A week in Goa');
    wrapper.unmount();
  });

  it('reads the embedded post instead of fetching', async () => {
    embed(jsonForScript(toEmbedded(post({ title: 'Embedded' }))));
    const { wrapper } = await open();
    expect(wrapper.find('h1').text()).toBe('Embedded');
    expect(getPublishedBySlug).not.toHaveBeenCalled();
    expect(document.getElementById('post-data')).toBeNull();
    expect(canonical()).toBe('https://spanion.in/blog/goa');
    expect(ads.loadAds).toHaveBeenCalledOnce();
    expect(await wholePageShown()).toBe(true);
    wrapper.unmount();
  });

  it.each([
    ['another slug', jsonForScript(toEmbedded(post({ slug: 'other' })))],
    ['malformed JSON', '{'],
  ])('fetches when the embedded post has %s', async (_, text) => {
    embed(text);
    const { wrapper } = await open();
    expect(getPublishedBySlug).toHaveBeenCalledWith('goa');
    expect(document.getElementById('post-data')).toBeNull();
    wrapper.unmount();
  });

  it('ignores a post that arrives after the visitor left', async () => {
    let finish!: (p: Post | null) => void;
    getPublishedBySlug.mockReturnValue(new Promise((r) => (finish = r)));
    const { wrapper, router } = await open();
    await router.push('/privacy');
    finish(null);
    await flushPromises();
    expect(ads.reloadIfAdsLoaded).not.toHaveBeenCalled();
    expect(wrapper.text()).not.toContain('404');
    wrapper.unmount();
    expect(await wholePageShown()).toBe(true);
  });

  it('shares with the Web Share API', async () => {
    const share = vi.fn(() => Promise.resolve());
    const writeText = vi.fn();
    const { wrapper } = await open();
    stubNavigator({ share, clipboard: { writeText } });
    await button(wrapper, 'Share')?.trigger('click');
    await flushPromises();
    expect(share).toHaveBeenCalledWith({
      title: 'A week in Goa',
      url: 'https://spanion.in/blog/goa',
    });
    expect(writeText).not.toHaveBeenCalled();
    expect(wrapper.text()).not.toContain('Link copied');
    wrapper.unmount();
  });

  it('does nothing when the reader closes the share sheet', async () => {
    const share = vi.fn(() =>
      Promise.reject(new DOMException('no', 'AbortError')),
    );
    const writeText = vi.fn();
    const { wrapper } = await open();
    stubNavigator({ share, clipboard: { writeText } });
    await button(wrapper, 'Share')?.trigger('click');
    await flushPromises();
    expect(share).toHaveBeenCalledOnce();
    expect(writeText).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('copies the link without the Web Share API', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { wrapper } = await open();
    stubNavigator({ clipboard: { writeText } });
    await button(wrapper, 'Share')?.trigger('click');
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith('https://spanion.in/blog/goa');
    expect(wrapper.find('[role="status"]').text()).toBe('Link copied');
    wrapper.unmount();
  });

  it('shows the link when it cannot be copied', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { wrapper } = await open();
    stubNavigator({});
    await button(wrapper, 'Share')?.trigger('click');
    await flushPromises();
    expect(wrapper.find('[role="status"]').text()).toBe(
      'https://spanion.in/blog/goa',
    );
    wrapper.unmount();
  });
});

describe('BlogPost with ads already loaded and no post to show', () => {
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

  it('reloads when the post fails to load', async () => {
    getPublishedBySlug.mockRejectedValue(new Error('offline'));
    const { wrapper } = await open();
    expect(ads.reloadIfAdsLoaded).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('reloads when the post is missing', async () => {
    getPublishedBySlug.mockResolvedValue(null);
    const { wrapper } = await open();
    expect(ads.reloadIfAdsLoaded).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('does not reload when the post is shown', async () => {
    const { wrapper } = await open();
    expect(ads.reloadIfAdsLoaded).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('cannot loop: no reload for a second failure after the fresh load', async () => {
    const reload = vi.fn();
    ads.reloadIfAdsLoaded.mockImplementation(() => {
      if (ads.adsLoaded()) reload();
    });
    getPublishedBySlug.mockRejectedValue(new Error('offline'));
    const { wrapper } = await open();
    expect(reload).toHaveBeenCalledOnce();

    ads.adsLoaded.mockReturnValue(false);
    await button(wrapper, 'Try again')?.trigger('click');
    await flushPromises();
    expect(getPublishedBySlug).toHaveBeenCalledTimes(2);
    expect(reload).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('does not reload for a failure after the visitor left', async () => {
    let fail!: (error: Error) => void;
    getPublishedBySlug.mockReturnValue(new Promise((_, r) => (fail = r)));
    const { wrapper, router } = await open();
    await router.push('/privacy');
    fail(new Error('offline'));
    await flushPromises();
    expect(ads.reloadIfAdsLoaded).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
