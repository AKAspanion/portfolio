import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import type { OwnerState } from '@/composables/useOwner';
import type { Post } from '@/posts';
import { useUiStore } from '@/stores/ui';
import { mountWithApp } from '@/test/mount';

import BlogManage from '../BlogManage.vue';

const configured = vi.hoisted(() => vi.fn<() => boolean>());
vi.mock('@/plugins/firebase', () => ({ blogConfigured: configured }));
const owner = vi.hoisted(() => ({ signIn: vi.fn(), signOut: vi.fn() }));
const state = ref<OwnerState>('owner');
vi.mock('@/composables/useOwner', () => ({
  useOwner: () => ({ state, ...owner }),
}));
const manager = vi.hoisted(() => ({
  listAll: vi.fn<() => Promise<Post[]>>(),
  newPostId: vi.fn(() => 'new123'),
  savePost: vi.fn(),
}));
vi.mock('@/util/postsManager', () => manager);
vi.mock('@/views/BlogEditor.vue', () => ({
  default: { template: '<div />' },
}));

const post = (more: Partial<Post>): Post => ({
  id: 'p1',
  title: 'My trip',
  slug: 'my-trip',
  excerpt: 'Sea.',
  seoTitle: '',
  seoDescription: '',
  cover: null,
  tags: [],
  lang: 'en',
  content: { type: 'doc', content: [] },
  status: 'published',
  readingMinutes: 1,
  createdAt: new Date('2026-11-01T12:00:00.000Z'),
  updatedAt: new Date('2026-11-05T12:00:00.000Z'),
  publishedAt: new Date('2026-11-02T12:00:00.000Z'),
  ...more,
});
const posts = [
  post({}),
  post({
    id: 'd1',
    title: 'Half an idea',
    slug: 'half-an-idea',
    status: 'draft',
    publishedAt: null,
    updatedAt: new Date('2026-11-04T12:00:00.000Z'),
  }),
];
const failure = (code: string) =>
  Object.assign(new Error('secret detail'), { code });

const consoleError = vi.spyOn(console, 'error');
const robots = () =>
  document.head.querySelector('meta[name="robots"]')?.getAttribute('content') ??
  null;

async function open(path = '/blog/manage') {
  const mounted = await mountWithApp(BlogManage, {}, path);
  await flushPromises();
  const button = (text: string) =>
    mounted.wrapper.findAll('button').find((b) => b.text() === text);
  return { ...mounted, button };
}

beforeEach(() => {
  consoleError.mockImplementation(() => {});
  configured.mockReturnValue(true);
  state.value = 'owner';
  owner.signIn.mockResolvedValue(undefined);
  owner.signOut.mockImplementation(() => {
    state.value = 'signed-out';
    return Promise.resolve();
  });
  manager.listAll.mockResolvedValue(posts);
  manager.newPostId.mockReturnValue('new123');
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  vi.resetAllMocks();
  document.head.innerHTML = '';
  document.title = '';
  document.body.innerHTML = '';
});

describe('who sees the manager', () => {
  it('nobody without a configuration', async () => {
    configured.mockReturnValue(false);
    state.value = 'signed-out';
    const { wrapper, button } = await open();
    expect(wrapper.text()).toContain("The blog isn't available right now");
    expect(button('Sign in with Google')).toBeUndefined();
    expect(manager.listAll).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('waits for the session', async () => {
    state.value = 'loading';
    const { wrapper, button } = await open();
    expect(wrapper.get('[role="progressbar"]').attributes('aria-label')).toBe(
      'Loading',
    );
    expect(button('Sign in with Google')).toBeUndefined();
    expect(manager.listAll).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it.each([
    ['signed-out', 'Sign in to write and publish posts.'],
    ['not-allowed', "This account can't manage the blog."],
  ] as const)('offers the sign-in when %s', async (value, text) => {
    state.value = value;
    const { wrapper, button } = await open();
    expect(wrapper.text()).toContain(text);
    expect(manager.listAll).not.toHaveBeenCalled();
    await button('Sign in with Google')?.trigger('click');
    expect(owner.signIn).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('lists the posts once the owner is signed in', async () => {
    state.value = 'signed-out';
    const { wrapper } = await open();
    state.value = 'owner';
    await flushPromises();
    expect(manager.listAll).toHaveBeenCalledOnce();
    expect(wrapper.text()).toContain('My trip');
    wrapper.unmount();
  });

  it('says when signing in fails, and logs the code once', async () => {
    state.value = 'signed-out';
    owner.signIn.mockRejectedValue(failure('auth/network-request-failed'));
    const { wrapper, button } = await open();
    await button('Sign in with Google')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain("Couldn't sign in");
    expect(consoleError.mock.calls).toEqual([
      ['Could not sign in', 'auth/network-request-failed'],
    ]);
    wrapper.unmount();
  });
});

describe('the table', () => {
  it('shows every post, with View for the published ones', async () => {
    const { wrapper } = await open();
    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(2);
    const [published, draft] = rows;
    for (const text of [
      'My trip',
      'Published',
      '5 November 2026',
      '2 November 2026',
    ]) {
      expect(published?.text()).toContain(text);
    }
    expect(published?.get('a[href="/blog/manage/p1"]').text()).toBe('Edit');
    expect(published?.get('a[href="/blog/my-trip"]').text()).toBe('View');

    expect(draft?.text()).toContain('Half an idea');
    expect(draft?.text()).toContain('Draft');
    expect(draft?.text()).toContain('4 November 2026');
    expect(draft?.get('a[href="/blog/manage/d1"]').text()).toBe('Edit');
    expect(draft?.find('a[href="/blog/half-an-idea"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('tells the links of one post from those of another', async () => {
    const { wrapper } = await open();
    const names = wrapper
      .findAll('tbody a')
      .map((link) => link.attributes('aria-label'));
    expect(names).toEqual([
      'Edit: My trip',
      'View: My trip',
      'Edit: Half an idea',
    ]);
    wrapper.unmount();
  });

  it('says when there are no posts', async () => {
    manager.listAll.mockResolvedValue([]);
    const { wrapper } = await open();
    expect(wrapper.text()).toContain('No posts yet');
    expect(wrapper.find('table').exists()).toBe(false);
    wrapper.unmount();
  });

  it('opens a new post without writing anything', async () => {
    const { wrapper, router, button } = await open();
    await button('New post')?.trigger('click');
    await vi.waitFor(() =>
      expect(router.currentRoute.value.path).toBe('/blog/manage/new123'),
    );
    expect(manager.savePost).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('signs out', async () => {
    const { wrapper, button } = await open();
    await button('Sign out')?.trigger('click');
    await flushPromises();
    expect(owner.signOut).toHaveBeenCalledOnce();
    expect(wrapper.text()).toContain('Sign in to write and publish posts.');
    expect(wrapper.text()).not.toContain('My trip');
    wrapper.unmount();
  });

  it('says when signing out fails', async () => {
    owner.signOut.mockRejectedValue(failure('auth/network-request-failed'));
    const { wrapper, button } = await open();
    await button('Sign out')?.trigger('click');
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toBe("Couldn't sign out");
    expect(consoleError.mock.calls).toEqual([
      ['Could not sign out', 'auth/network-request-failed'],
    ]);
    wrapper.unmount();
  });
});

describe('when the posts do not load', () => {
  it.each(['permission-denied', 'unauthenticated'])(
    'signs out a session refused with %s',
    async (code) => {
      manager.listAll.mockRejectedValue(failure(code));
      const { wrapper, button } = await open();
      expect(owner.signOut).toHaveBeenCalledOnce();
      expect(wrapper.text()).toContain(
        'Your session has ended. Sign in again.',
      );
      expect(button('Sign in with Google')).toBeDefined();
      expect(consoleError.mock.calls).toEqual([
        ['Could not load the posts', code],
      ]);
      wrapper.unmount();
    },
  );

  it('asks to sign in again even when signing out fails', async () => {
    manager.listAll.mockRejectedValueOnce(failure('permission-denied'));
    owner.signOut.mockRejectedValue(failure('auth/network-request-failed'));
    const { wrapper, button } = await open();
    expect(wrapper.text()).toContain('Your session has ended. Sign in again.');
    // The state never left 'owner', so the sign-in itself must bring it back.
    await button('Sign in with Google')?.trigger('click');
    await flushPromises();
    expect(wrapper.findAll('tbody tr')).toHaveLength(2);
    wrapper.unmount();
  });

  it('says why another account is refused after that', async () => {
    manager.listAll.mockRejectedValue(failure('permission-denied'));
    const { wrapper } = await open();
    state.value = 'not-allowed';
    await flushPromises();
    expect(wrapper.text()).toContain("This account can't manage the blog.");
    wrapper.unmount();
  });

  it('offers to try again, once at a time', async () => {
    manager.listAll.mockRejectedValueOnce(failure('unavailable'));
    const { wrapper, button } = await open();
    expect(wrapper.get('[role="alert"]').text()).toContain(
      "Couldn't load posts",
    );
    expect(owner.signOut).not.toHaveBeenCalled();
    const again = button('Try again');
    void again?.trigger('click');
    await again?.trigger('click');
    await flushPromises();
    expect(manager.listAll).toHaveBeenCalledTimes(2);
    expect(wrapper.findAll('tbody tr')).toHaveLength(2);
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    wrapper.unmount();
  });
});

describe('the page', () => {
  it('is kept out of search engines while it is shown', async () => {
    document.head.innerHTML =
      '<link rel="canonical" href="https://spanion.in/" />';
    document.title = 'Before';
    const { wrapper } = await open();
    expect(robots()).toBe('noindex');
    expect(document.title).toContain('Blog manager');
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(useUiStore().loaded).toBe(true);
    wrapper.unmount();
    expect(robots()).toBeNull();
    expect(document.title).toBe('Before');
    expect(document.head.querySelector('link[rel="canonical"]')).not.toBeNull();
  });

  it('says once that images of a deleted post are left', async () => {
    const { wrapper, router } = await open('/blog/manage?left=images');
    expect(wrapper.text()).toContain(
      "The post was deleted, but some images couldn't be removed.",
    );
    // A reload mustn't say it again.
    expect(router.currentRoute.value.fullPath).toBe('/blog/manage');
    wrapper.unmount();
  });
});
