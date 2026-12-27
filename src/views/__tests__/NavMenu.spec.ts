import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useUiStore } from '@/stores/ui';
import { mountWithApp } from '@/test/mount';

import NavMenu from '../NavMenu.vue';

const goTo = vi.hoisted(() => vi.fn());
vi.mock('vuetify', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vuetify')>()),
  useGoTo: () => goTo,
}));

async function openMenu() {
  const mounted = await mountWithApp(NavMenu);
  useUiStore().navMenu = true;
  await flushPromises();
  return mounted;
}

afterEach(() => {
  goTo.mockClear();
  document.body.innerHTML = '';
});

describe('NavMenu', () => {
  it('links the Blog item to /blog and closes', async () => {
    const { wrapper, router } = await openMenu();
    const blog = wrapper.find('nav a[href="/blog"]');
    expect(blog.text()).toBe('blog');
    await blog.trigger('click');
    await vi.waitFor(() =>
      expect(router.currentRoute.value.path).toBe('/blog'),
    );
    expect(useUiStore().navMenu).toBe(false);
    expect(goTo).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('leaves a click for a new tab to the browser', async () => {
    const { wrapper, router } = await openMenu();
    // jsdom would try to follow the link; the component has had the click.
    wrapper.element.addEventListener('click', (e: Event) => e.preventDefault());
    await wrapper.find('nav a[href="/blog"]').trigger('click', {
      metaKey: true,
    });
    await flushPromises();
    expect(router.currentRoute.value.path).toBe('/');
    wrapper.unmount();
  });

  it('still scrolls to a section', async () => {
    const section = document.createElement('section');
    section.id = 'skills';
    document.body.append(section);
    const { wrapper } = await openMenu();
    await wrapper.find('nav a[href="#skills"]').trigger('click');
    expect(goTo).toHaveBeenCalledWith(section);
    expect(useUiStore().navMenu).toBe(false);
    wrapper.unmount();
  });
});

// Seven items don't fit a short screen. jsdom lays nothing out, so the heights
// are given.
describe('NavMenu on a short screen', () => {
  async function wheel(scrollHeight: number) {
    const { wrapper } = await openMenu();
    const menu = wrapper.element as HTMLElement;
    Object.defineProperty(menu, 'scrollHeight', { value: scrollHeight });
    Object.defineProperty(menu, 'clientHeight', { value: 568 });
    const page = vi.fn();
    window.addEventListener('wheel', page);
    await wrapper.find('nav').trigger('wheel', { deltaY: 100 });
    window.removeEventListener('wheel', page);
    wrapper.unmount();
    return page;
  }

  it('keeps the wheel for itself while it can scroll', async () => {
    expect(await wheel(724)).not.toHaveBeenCalled();
  });

  it('leaves the wheel to the page when it fits', async () => {
    expect(await wheel(568)).toHaveBeenCalled();
  });

  it('opens at its top again', async () => {
    const { wrapper } = await openMenu();
    wrapper.element.scrollTop = 120;
    useUiStore().navMenu = false;
    await flushPromises();
    useUiStore().navMenu = true;
    await flushPromises();
    expect(wrapper.element.scrollTop).toBe(0);
    wrapper.unmount();
  });
});
