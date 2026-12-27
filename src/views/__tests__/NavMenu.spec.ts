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
