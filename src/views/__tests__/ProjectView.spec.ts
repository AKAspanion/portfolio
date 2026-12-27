import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from 'vue-router';

import { projectPages } from '@/projects';
import { makeRouter } from '@/router';
import { useUiStore } from '@/stores/ui';
import { mountWithApp } from '@/test/mount';
import { pageShown, whenPageShown } from '@/util/pageSwap';

import ProjectView from '../ProjectView.vue';

const loadAds = vi.hoisted(() => vi.fn());
vi.mock('@/util/ads', () => ({ loadAds, adsLoaded: () => false }));

const loadArticle = vi.hoisted(() =>
  vi.fn<(slug: string) => Promise<string>>(),
);
vi.mock('@/projects', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/projects')>()),
  loadArticle,
}));

const article = (slug: string) =>
  Promise.resolve(
    `<h2>About ${slug}</h2><pre><code>a long line</code></pre><p>Text.</p>`,
  );

const canonical = () =>
  document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') ??
  null;

async function open(path = '/projects/flashcards') {
  const mounted = await mountWithApp(ProjectView, {}, path);
  await flushPromises();
  return mounted;
}

/** Whether the page says it is at its full height. */
async function wholePageShown() {
  let shown = false;
  void whenPageShown({ whole: true }).then(() => (shown = true));
  await flushPromises();
  return shown;
}

beforeEach(() => {
  loadArticle.mockImplementation(article);
  pageShown();
  // A failed article is logged; the tests that fail one say so themselves.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  loadAds.mockClear();
  loadArticle.mockReset();
  vi.restoreAllMocks();
  document.head.innerHTML = '';
  document.title = '';
});

describe('ProjectView', () => {
  it('shows the name, summary, cover and article', async () => {
    const { wrapper } = await open();
    expect(wrapper.findAll('h1')).toHaveLength(1);
    expect(wrapper.find('h1').text()).toBe('Flashcards');
    expect(wrapper.text()).toContain(
      'A free study app that schedules each card with spaced repetition',
    );
    const cover = wrapper.find('img');
    expect(cover.attributes()).toMatchObject({
      src: '/images/ss/fc.webp',
      alt: 'An early version of Flashcards, with card sets on coloured tiles',
      width: '1920',
      height: '1080',
    });
    expect(wrapper.find('article[lang="en"] h2').text()).toBe(
      'About flashcards',
    );
    expect(loadArticle).toHaveBeenCalledWith('flashcards');
    wrapper.unmount();
  });

  it('shows the facts', async () => {
    const { wrapper } = await open();
    const facts = wrapper.find('dl').text();
    for (const text of [
      'Started',
      '2019',
      'Status',
      'In active development',
      'Built with',
      'Vue, TypeScript, Vuetify, Firebase',
    ]) {
      expect(facts).toContain(text);
    }
    wrapper.unmount();
  });

  it('shows an archived project with its live site and source', async () => {
    const { wrapper } = await open('/projects/snake-game');
    expect(wrapper.find('h1').text()).toBe('Snake Game');
    expect(wrapper.text()).toContain(
      'The classic snake game with its whole state in Redux',
    );
    expect(wrapper.find('img').attributes('src')).toBe('/images/ss/snake.webp');
    const facts = wrapper.find('dl').text();
    expect(facts).toContain('2019');
    expect(facts).toContain('Archived');
    for (const url of [
      'https://akaspanion.github.io/react-redux-snake/',
      'https://github.com/AKAspanion/react-redux-snake',
    ]) {
      expect(wrapper.find(`a[href="${url}"]`).exists(), url).toBe(true);
    }
    expect(wrapper.find('article').text()).toContain('About snake-game');
    wrapper.unmount();
  });

  it('offers only the source for a project with no live site', async () => {
    const { wrapper } = await open('/projects/grocery-app');
    expect(wrapper.find('h1').text()).toBe('Grocery App Prototype');
    expect(wrapper.text()).toContain('Source code');
    expect(wrapper.text()).not.toContain('Open the app');
    expect(
      wrapper
        .find('a[href="https://github.com/AKAspanion/react-native-grocery"]')
        .exists(),
    ).toBe(true);
    wrapper.unmount();
  });

  it('opens the source in a new tab', async () => {
    const { wrapper } = await open();
    const source = wrapper.find(
      'a[href="https://github.com/AKAspanion/flash-cards"]',
    );
    expect(source.text()).toContain('Source code');
    expect(source.text()).toContain('opens in a new tab');
    expect(source.attributes('target')).toBe('_blank');
    expect(source.attributes('rel')).toBe('noopener noreferrer');
    wrapper.unmount();
  });

  it('lists the other thirteen projects and links back to them all', async () => {
    const { wrapper } = await open();
    const links = wrapper
      .findAll('nav a[href^="/projects/"]')
      .map((a) => a.attributes('href'));
    expect(links).toEqual(
      projectPages
        .filter((p) => p.slug !== 'flashcards')
        .map((p) => `/projects/${p.slug}`),
    );
    expect(links).toHaveLength(13);
    expect(wrapper.find('a[href="/#projects"]').text()).toContain(
      'Back to all projects',
    );
    wrapper.unmount();
  });

  it('has the site footer', async () => {
    const { wrapper } = await open();
    expect(wrapper.find('footer a[href="/privacy"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('describes itself in the head while shown, and shows the controls', async () => {
    document.title = 'Before';
    const { wrapper } = await open();
    expect(document.title).toBe('Flashcards — Ankit Kumar Pandit');
    expect(canonical()).toBe('https://spanion.in/projects/flashcards');
    expect(useUiStore().loaded).toBe(true);
    wrapper.unmount();
    expect(document.title).toBe('Before');
    expect(canonical()).toBeNull();
  });

  it('changes everything on a move to another project', async () => {
    document.title = 'Before';
    const { wrapper, router } = await open();
    await router.push('/projects/splitify');
    await flushPromises();

    expect(wrapper.find('h1').text()).toBe('Splitify');
    expect(wrapper.find('article').text()).toContain('About splitify');
    expect(wrapper.find('article').text()).not.toContain('About flashcards');
    expect(document.title).toBe('Splitify — Ankit Kumar Pandit');
    expect(canonical()).toBe('https://spanion.in/projects/splitify');
    expect(
      document.head.querySelectorAll('link[rel="canonical"]'),
    ).toHaveLength(1);
    wrapper.unmount();
    expect(document.title).toBe('Before');
  });

  it('keeps showing its project while the next page is taking over', async () => {
    const { wrapper, router } = await open();
    await router.push('/privacy');
    await flushPromises();
    expect(wrapper.find('h1').text()).toBe('Flashcards');
    wrapper.unmount();
  });

  it('requests ads once, only after the article has rendered', async () => {
    let finish!: (html: string) => void;
    loadArticle.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { wrapper } = await open();
    expect(loadAds).not.toHaveBeenCalled();

    let rendered = '';
    loadAds.mockImplementationOnce(() => {
      rendered = wrapper.find('article').text();
    });
    finish('<p>Here now.</p>');
    await flushPromises();

    expect(loadAds).toHaveBeenCalledOnce();
    expect(rendered).toBe('Here now.');
    wrapper.unmount();
  });

  it('requests no ads for an article that arrives after the visitor left', async () => {
    let finish!: (html: string) => void;
    loadArticle.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { wrapper, router } = await open();
    await router.push('/privacy');
    finish('<p>Too late.</p>');
    await flushPromises();
    expect(loadAds).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('ignores an article that arrives after a move to another project', async () => {
    let finish!: (html: string) => void;
    loadArticle.mockReturnValueOnce(
      new Promise((resolve) => (finish = resolve)),
    );
    const { wrapper, router } = await open();
    await router.push('/projects/splitify');
    await flushPromises();
    finish('<p>The old one.</p>');
    await flushPromises();
    expect(wrapper.find('article').text()).toContain('About splitify');
    wrapper.unmount();
  });

  it('says so when the article fails, and requests no ads', async () => {
    loadArticle.mockRejectedValue(new Error('offline'));
    const { wrapper } = await open();
    expect(wrapper.find('[role="alert"]').text()).toContain(
      "This page didn't load.",
    );
    expect(wrapper.find('button').text()).toBe('Try again');
    expect(wrapper.find('h1').text()).toBe('Flashcards');
    expect(loadAds).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(new Error('offline'));
    expect(await wholePageShown()).toBe(true);
    wrapper.unmount();
  });

  it('holds the page until its article has rendered', async () => {
    let finish!: (html: string) => void;
    loadArticle.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { wrapper } = await open();
    expect(await wholePageShown()).toBe(false);
    finish('<p>Here now.</p>');
    expect(await wholePageShown()).toBe(true);
    wrapper.unmount();
  });

  it('holds nothing for an article the visitor did not wait for', async () => {
    loadArticle.mockReturnValue(new Promise(() => {}));
    const { wrapper } = await open();
    wrapper.unmount();
    expect(await wholePageShown()).toBe(true);
  });

  it('tries again when asked', async () => {
    loadArticle.mockRejectedValueOnce(new Error('offline'));
    const { wrapper } = await open();
    await wrapper.find('button').trigger('click');
    await flushPromises();
    expect(loadArticle).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(wrapper.find('article').text()).toContain('About flashcards');
    expect(loadAds).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('reloads the page when trying again fails too', async () => {
    // A browser may remember that a chunk failed, so only a reload helps.
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    loadArticle.mockRejectedValue(new Error('gone'));
    const { wrapper } = await open();
    expect(reload).not.toHaveBeenCalled();
    await wrapper.find('button').trigger('click');
    await flushPromises();
    expect(reload).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
    wrapper.unmount();
  });

  it('lets the keyboard scroll a code block', async () => {
    const { wrapper } = await open();
    expect(wrapper.find('pre').attributes('tabindex')).toBe('0');
    wrapper.unmount();
  });

  it('shows Hindi labels and keeps the article in English', async () => {
    const { wrapper } = await open();
    wrapper.vm.$i18n.locale = 'hi';
    await flushPromises();
    expect(wrapper.text()).toContain('सोर्स कोड');
    expect(wrapper.text()).toContain('और प्रोजेक्ट');
    expect(wrapper.find('article').attributes('lang')).toBe('en');
    expect(wrapper.find('h1').attributes('lang')).toBe('en');
    wrapper.unmount();
  });
});

describe('the project route', () => {
  async function routeName(path: string) {
    const router = makeRouter(createMemoryHistory());
    await router.push(path);
    return router.currentRoute.value.name;
  }

  it.each(projectPages.map((p) => p.slug))('serves %s', async (slug) => {
    expect(await routeName(`/projects/${slug}`)).toBe('project');
  });

  it.each([
    '/projects/nope',
    '/projects/constructor',
    '/projects/%E0',
    '/projects/Flashcards',
    '/projects/flashcards-2',
    '/projects/flashcards/extra',
  ])('sends %s to the 404 page', async (path) => {
    expect(await routeName(path)).toBe('not-found');
  });
});
