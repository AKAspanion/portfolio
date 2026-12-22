import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { content } from '@/content';
import { useUiStore } from '@/stores/ui';
import { mountWithApp } from '@/test/mount';

import HomeView from '../HomeView.vue';

const loadAds = vi.hoisted(() => vi.fn());
vi.mock('@/util/ads', () => ({ loadAds, adsLoaded: () => false }));

describe('HomeView', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    loadAds.mockClear();
  });

  it('renders every section with its content straight away', async () => {
    const { wrapper } = await mountWithApp(HomeView);
    for (const id of ['home', 'projects', 'skills', 'experience', 'contact']) {
      expect(wrapper.find(`#${id}`).exists(), id).toBe(true);
    }
    expect(wrapper.findAll('.work-grid__item')).toHaveLength(
      content.en.projects.length,
    );
    expect(wrapper.findAll('.skill-grid__item')).toHaveLength(
      content.en.skills.length,
    );
    expect(wrapper.findAll('.exp-grid__item')).toHaveLength(
      content.en.experience.length,
    );
    wrapper.unmount();
  });

  it('requests ads only after the intro, once content is shown', async () => {
    const { wrapper } = await mountWithApp(HomeView);
    expect(loadAds).not.toHaveBeenCalled();
    expect(useUiStore().loaded).toBe(false);

    await vi.advanceTimersByTimeAsync(1500);

    expect(useUiStore().loaded).toBe(true);
    expect(loadAds).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('opens external links safely in a new tab', async () => {
    const { wrapper } = await mountWithApp(HomeView);
    const external = wrapper.findAll('a[target="_blank"]');
    expect(external.length).toBeGreaterThan(0);
    for (const link of external) {
      expect(link.attributes('rel')).toContain('noopener');
      expect(link.attributes('href')).toMatch(/^https:\/\//);
    }
    wrapper.unmount();
  });

  it('links the contact email', async () => {
    const { wrapper } = await mountWithApp(HomeView);
    const link = wrapper.find('a[href^="mailto:"]');
    expect(link.attributes('href')).toBe('mailto:panditankit1995@gmail.com');
    expect(link.text()).toBe('panditankit1995@gmail.com');
    wrapper.unmount();
  });

  it('has the about section between the intro and the projects', async () => {
    const { wrapper } = await mountWithApp(HomeView);
    const ids = wrapper.findAll('section').map((s) => s.attributes('id'));
    expect(ids.slice(0, 3)).toEqual(['home', 'about', 'projects']);
    const about = wrapper.find('#about');
    expect(about.find('h2').text()).toBe('ABOUT');
    const paragraphs = about.findAll('p');
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]?.text()).toContain('GeekyAnts');
    expect(paragraphs[1]?.text()).toContain('UI Neumorphism');
    wrapper.unmount();
  });

  it('links the privacy policy from the footer', async () => {
    const { wrapper } = await mountWithApp(HomeView);
    expect(wrapper.find('footer a[href="/privacy"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('describes itself in the head while shown', async () => {
    document.title = 'Another page';
    const { wrapper } = await mountWithApp(HomeView);
    expect(document.title).toBe('Ankit Kumar Pandit — Software Engineer');
    expect(
      document.head
        .querySelector('link[rel="canonical"]')
        ?.getAttribute('href'),
    ).toBe('https://spanion.in/');
    wrapper.unmount();
    expect(document.title).toBe('Another page');
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
  });

  describe('project cards', () => {
    const original = [...content.en.projects];
    const base = original[0]!;

    beforeEach(() => {
      content.en.projects.splice(
        0,
        content.en.projects.length,
        { ...base, name: 'Own page', img: 'fc', page: 'flashcards' },
        { ...base, name: 'Elsewhere', img: 'dino', page: undefined },
      );
    });
    afterEach(() => {
      content.en.projects.splice(0, content.en.projects.length, ...original);
    });

    const cardLink = async () => {
      const mounted = await mountWithApp(HomeView);
      const links = mounted.wrapper.findAll('.work-grid__view-link a');
      return { ...mounted, own: links[0]!, other: links[1]! };
    };

    it('links a project with a page to it, in the same tab', async () => {
      const { wrapper, own } = await cardLink();
      expect(own.attributes('href')).toBe('/projects/flashcards');
      expect(own.attributes('target')).toBeUndefined();
      wrapper.unmount();
    });

    it('opens the site of a project without a page in a new tab', async () => {
      const { wrapper, other } = await cardLink();
      expect(other.attributes('href')).toBe(base.link);
      expect(other.attributes('target')).toBe('_blank');
      wrapper.unmount();
    });

    it('moves to the page without reloading the site', async () => {
      const { wrapper, router, own } = await cardLink();
      const push = vi.spyOn(router, 'push');
      const click = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
      });
      own.element.dispatchEvent(click);
      expect(click.defaultPrevented).toBe(true);
      expect(push).toHaveBeenCalledWith('/projects/flashcards');
      wrapper.unmount();
    });

    it('leaves a click with a modifier key to the browser', async () => {
      const { wrapper, router, own } = await cardLink();
      const push = vi.spyOn(router, 'push');
      // jsdom can't follow links; stop it trying, after the card has seen it.
      let prevented: boolean | undefined;
      const stop = (e: Event) => {
        prevented = e.defaultPrevented;
        e.preventDefault();
      };
      document.addEventListener('click', stop);
      own.element.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          metaKey: true,
        }),
      );
      document.removeEventListener('click', stop);
      expect(prevented).toBe(false);
      expect(push).not.toHaveBeenCalled();
      wrapper.unmount();
    });
  });

  it('shows the current year in the footer', async () => {
    const { wrapper } = await mountWithApp(HomeView);
    expect(wrapper.find('footer').text()).toContain(
      String(new Date().getFullYear()),
    );
    wrapper.unmount();
  });
});
