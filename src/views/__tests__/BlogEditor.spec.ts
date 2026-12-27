import type { JSONContent } from '@tiptap/vue-3';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import { RouterView } from 'vue-router';

import PostEditor from '@/components/PostEditor.vue';
import type { OwnerState } from '@/composables/useOwner';
import type { Post } from '@/posts';
import { useUiStore } from '@/stores/ui';
import { mountWithApp } from '@/test/mount';
import { SlugTakenError, type PostDraft } from '@/util/postsManager';

const configured = vi.hoisted(() => vi.fn<() => boolean>());
vi.mock('@/plugins/firebase', () => ({ blogConfigured: configured }));
const owner = vi.hoisted(() => ({ signIn: vi.fn(), signOut: vi.fn() }));
const state = ref<OwnerState>('owner');
vi.mock('@/composables/useOwner', () => ({
  useOwner: () => ({ state, ...owner }),
}));
const manager = vi.hoisted(() => ({
  getPost: vi.fn<(id: string) => Promise<Post | null>>(),
  savePost: vi.fn<(draft: PostDraft) => Promise<void>>(),
  publishPost: vi.fn<(id: string) => Promise<void>>(),
  unpublishPost: vi.fn<(id: string) => Promise<void>>(),
  deletePost: vi.fn<(id: string) => Promise<{ imagesLeft: boolean }>>(),
  uploadImage: vi.fn(),
  listAll: vi.fn<() => Promise<Post[]>>(),
  newPostId: vi.fn(),
}));
// validateDraft() and SlugTakenError stay real.
vi.mock('@/util/postsManager', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/util/postsManager')>()),
  ...manager,
}));
const resizeImage = vi.hoisted(() => vi.fn());
vi.mock('@/util/resizeImage', () => ({ resizeImage }));

const text = (value: string): JSONContent => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: value }] }],
});
const cover = {
  url: 'https://img.example/old.webp',
  path: 'blog/p1/old.webp',
  alt: 'Old cover',
  width: 100,
  height: 50,
};
const draftPost: Post = {
  id: 'p1',
  title: 'My trip',
  slug: 'my-trip',
  excerpt: 'Sea.',
  seoTitle: '',
  seoDescription: '',
  cover: null,
  tags: ['travel', 'food'],
  lang: 'hi',
  content: text('Hello'),
  status: 'draft',
  readingMinutes: 1,
  createdAt: new Date('2026-11-01T12:00:00.000Z'),
  updatedAt: new Date('2026-11-05T12:00:00.000Z'),
  publishedAt: null,
};
const published: Post = {
  ...draftPost,
  status: 'published',
  publishedAt: new Date('2026-11-02T12:00:00.000Z'),
};
const failure = (code: string) => Object.assign(new Error('My trip'), { code });

const consoleError = vi.spyOn(console, 'error');
const confirm = vi.fn<(message?: string) => boolean>();

async function open(post: Post | null = draftPost, path = '/blog/manage/p1') {
  if (post) manager.getPost.mockResolvedValue(post);
  const App = defineComponent({ render: () => h(RouterView) });
  const { wrapper, router } = await mountWithApp(App, {}, path);
  await flushPromises();

  const labels = () => wrapper.findAll('label');
  const field = (label: string) => {
    const id = labels()
      .find((el) => el.text() === label)
      ?.attributes('for');
    return wrapper.get<HTMLInputElement>(`[id="${id}"]`);
  };
  /** What a screen reader says of a field: its errors, hints and counter. */
  const about = (label: string) => {
    const id = field(label).attributes('aria-describedby');
    return id ? wrapper.get(`[id="${id}"]`).text() : '';
  };
  const has = (label: string) => labels().some((el) => el.text() === label);
  const button = (label: string) =>
    wrapper.findAll('button').find((b) => b.text() === label);
  const click = async (label: string) => {
    await button(label)?.trigger('click');
    await flushPromises();
  };
  const pick = async (file: File) => {
    const input = field('Cover image');
    Object.defineProperty(input.element, 'files', {
      value: [file],
      configurable: true,
    });
    await input.trigger('change');
    await flushPromises();
  };
  const saved = () => manager.savePost.mock.lastCall?.[0];
  return {
    wrapper,
    router,
    field,
    about,
    has,
    button,
    click,
    pick,
    saved,
  };
}
type Opened = Awaited<ReturnType<typeof open>>;

/** A new post with everything it needs. */
async function openFilled() {
  const opened = await open(null, '/blog/manage/new123');
  await opened.field('Title').setValue('My Trip to Goa');
  await opened.field('Excerpt').setValue('Sea and sand.');
  return opened;
}

const body = ({ wrapper }: Opened) => wrapper.findComponent(PostEditor);
const leave = async ({ router }: Opened) => {
  await router.push('/blog/manage');
  return router.currentRoute.value.path === '/blog/manage';
};
const unload = () => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

beforeEach(() => {
  consoleError.mockImplementation(() => {});
  vi.stubGlobal('confirm', confirm);
  confirm.mockReturnValue(true);
  configured.mockReturnValue(true);
  state.value = 'owner';
  owner.signIn.mockResolvedValue(undefined);
  owner.signOut.mockImplementation(() => {
    state.value = 'signed-out';
    return Promise.resolve();
  });
  manager.getPost.mockResolvedValue(null);
  manager.savePost.mockResolvedValue(undefined);
  manager.publishPost.mockResolvedValue(undefined);
  manager.unpublishPost.mockResolvedValue(undefined);
  manager.deletePost.mockResolvedValue({ imagesLeft: false });
  manager.listAll.mockResolvedValue([]);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  vi.resetAllMocks();
  document.head.innerHTML = '';
  document.title = '';
  document.body.innerHTML = '';
});

describe('opening the editor', () => {
  it('says the blog is unavailable without a configuration', async () => {
    configured.mockReturnValue(false);
    state.value = 'signed-out';
    const { wrapper, button } = await open();
    expect(wrapper.text()).toContain("The blog isn't available right now");
    expect(button('Save')).toBeUndefined();
    expect(manager.getPost).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('asks for a sign-in first', async () => {
    state.value = 'signed-out';
    const { wrapper, button, field } = await open();
    expect(manager.getPost).not.toHaveBeenCalled();
    expect(button('Save')).toBeUndefined();
    await button('Sign in with Google')?.trigger('click');
    expect(owner.signIn).toHaveBeenCalledOnce();
    state.value = 'owner';
    await flushPromises();
    expect(field('Title').element.value).toBe('My trip');
    wrapper.unmount();
  });

  it('starts empty, in English, for an id with no post', async () => {
    const { wrapper, field, button } = await open(null);
    expect(manager.getPost).toHaveBeenCalledExactlyOnceWith('p1');
    for (const label of ['Title', 'Slug', 'Excerpt', 'SEO title', 'Tags']) {
      expect(field(label).element.value).toBe('');
    }
    expect(field('Language').element.value).toBe('en');
    expect(button('Unpublish')).toBeUndefined();
    wrapper.unmount();
  });

  it('shows the post it was given', async () => {
    const opened = await open({ ...draftPost, cover });
    const { wrapper, field } = opened;
    expect(field('Title').element.value).toBe('My trip');
    expect(field('Slug').element.value).toBe('my-trip');
    expect(field('Excerpt').element.value).toBe('Sea.');
    expect(field('Tags').element.value).toBe('travel, food');
    expect(field('Language').element.value).toBe('hi');
    expect(field('Cover image description').element.value).toBe('Old cover');
    expect(body(opened).props()).toEqual({
      modelValue: draftPost.content,
      postId: 'p1',
    });
    expect(wrapper.text()).toContain('Draft');
    wrapper.unmount();
  });

  it.each(['unavailable', 'bad-post-id'])(
    'never shows an empty form when loading fails with %s',
    async (code) => {
      manager.getPost.mockRejectedValueOnce(
        code === 'unavailable' ? failure(code) : new Error(code),
      );
      const { wrapper, button, click } = await open(null);
      expect(wrapper.get('[role="alert"]').text()).toContain(
        "Couldn't load posts",
      );
      expect(button('Save')).toBeUndefined();
      expect(consoleError.mock.calls).toEqual([
        ['Could not load the post', code],
      ]);
      await click('Try again');
      expect(button('Save')).toBeDefined();
      wrapper.unmount();
    },
  );

  it('signs out when the post may not be read', async () => {
    manager.getPost.mockRejectedValue(failure('permission-denied'));
    const { wrapper } = await open(null);
    expect(owner.signOut).toHaveBeenCalledOnce();
    expect(wrapper.text()).toContain('Your session has ended. Sign in again.');
    wrapper.unmount();
  });

  it('is kept out of search engines while it is shown', async () => {
    const { wrapper } = await open();
    const robots = () => document.head.querySelector('meta[name="robots"]');
    expect(robots()?.getAttribute('content')).toBe('noindex');
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(useUiStore().loaded).toBe(true);
    wrapper.unmount();
    expect(robots()).toBeNull();
  });

  it('shows the other post when the address changes to it', async () => {
    const opened = await open();
    const { wrapper, router, field } = opened;
    manager.getPost.mockResolvedValue({
      ...draftPost,
      id: 'p2',
      title: 'Another',
      content: text('Other text'),
    });
    await field('Title').setValue('Changed');
    confirm.mockReturnValue(false);
    await router.push('/blog/manage/p2');
    expect(confirm).toHaveBeenCalledOnce();
    expect(router.currentRoute.value.path).toBe('/blog/manage/p1');

    confirm.mockReturnValue(true);
    await router.push('/blog/manage/p2');
    await flushPromises();
    expect(field('Title').element.value).toBe('Another');
    expect(body(opened).props('postId')).toBe('p2');
    expect(body(opened).text()).toContain('Other text');
    expect(unload()).toBe(false);
    wrapper.unmount();
  });
});

describe('the slug', () => {
  it('follows the title until it is edited', async () => {
    const { wrapper, field } = await open(null);
    await field('Title').setValue('My Trip to Goa');
    expect(field('Slug').element.value).toBe('my-trip-to-goa');
    await field('Slug').setValue('goa');
    await field('Title').setValue('My Second Trip');
    expect(field('Slug').element.value).toBe('goa');
    wrapper.unmount();
  });

  it('that was chosen by hand is kept in a later visit', async () => {
    const { wrapper, field } = await open({ ...draftPost, slug: 'goa' });
    await field('Title').setValue('My Second Trip');
    expect(field('Slug').element.value).toBe('goa');
    wrapper.unmount();
  });

  it('is locked once the post has been published', async () => {
    const { wrapper, field, about } = await open({
      ...published,
      status: 'draft',
    });
    expect(field('Slug').element.readOnly).toBe(true);
    expect(about('Slug')).toContain(
      "The slug can't change once the post has been published, so its links keep working.",
    );
    await field('Title').setValue('My Second Trip');
    expect(field('Slug').element.value).toBe('my-trip');
    wrapper.unmount();
  });
});

describe('checking the fields', () => {
  it('wants a title', async () => {
    const { wrapper, field, about, click } = await open(null);
    expect(about('Title')).toBe('');
    await click('Save');
    expect(about('Title')).toBe('Required');
    expect(field('Title').attributes('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(field('Title').element);
    expect(manager.savePost).not.toHaveBeenCalled();
    await field('Title').setValue('My trip');
    expect(about('Title')).toBe('');
    wrapper.unmount();
  });

  it('wants a title of at most 200 characters', async () => {
    const { wrapper, field, about, click } = await openFilled();
    await field('Title').setValue('a'.repeat(201));
    await click('Save');
    expect(about('Title')).toBe('At most 200 characters');
    expect(manager.savePost).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('counts the characters of the SEO fields', async () => {
    const { wrapper, field, about, click } = await openFilled();
    for (const [label, max] of [
      ['SEO title', 70],
      ['SEO description', 160],
    ] as const) {
      expect(about(label)).toContain(`0 / ${max}`);
      expect(about(label)).toContain(
        'Leave empty to use the title or excerpt.',
      );
      await field(label).setValue('Goa');
      expect(about(label)).toContain(`3 / ${max}`);
    }
    await field('SEO title').setValue('a'.repeat(71));
    expect(about('SEO title')).toContain('71 / 70');
    await click('Save');
    expect(about('SEO title')).toContain('At most 70 characters');
    expect(manager.savePost).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it.each([
    ['Slug', 'A slug', 'Use lower-case letters, numbers and single hyphens'],
    ['Slug', 'manage', 'Use lower-case letters, numbers and single hyphens'],
    ['Tags', 'a_b', 'Tags use a–z, 0–9 and -, up to 30 characters'],
    ['Tags', 'a b c d e f g h i j k', 'At most 10 tags'],
  ])('says what is wrong with %s %j', async (label, value, message) => {
    const { wrapper, field, about, click } = await openFilled();
    await field(label).setValue(value);
    await click('Save');
    expect(about(label)).toContain(message);
    expect(manager.savePost).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

describe('Save', () => {
  it('saves what is in the form', async () => {
    const opened = await openFilled();
    const { wrapper, field, click, saved } = opened;
    await field('Title').setValue(' My Trip to Goa ');
    await field('Tags').setValue('Travel, food travel,');
    await field('Language').setValue('hi');
    body(opened).vm.$emit('update:modelValue', text('Sun'));
    await click('Save');
    expect(saved()).toEqual({
      id: 'new123',
      title: 'My Trip to Goa',
      slug: 'my-trip-to-goa',
      excerpt: 'Sea and sand.',
      seoTitle: '',
      seoDescription: '',
      cover: null,
      tags: ['travel', 'food'],
      lang: 'hi',
      content: text('Sun'),
    });
    expect(wrapper.get('[role="status"]').text()).toContain('Saved');
    await field('Excerpt').setValue('Sea.');
    expect(wrapper.get('[role="status"]').text()).not.toContain('Saved');
    wrapper.unmount();
  });

  it('says when the slug is taken, and keeps the content', async () => {
    manager.savePost.mockRejectedValueOnce(new SlugTakenError());
    const { wrapper, field, about, click } = await openFilled();
    await click('Save');
    expect(about('Slug')).toBe('Another post already uses this slug.');
    expect(field('Title').element.value).toBe('My Trip to Goa');
    expect(field('Excerpt').element.value).toBe('Sea and sand.');
    expect(unload()).toBe(true);
    // The other post may be gone by the next attempt.
    await click('Save');
    expect(manager.savePost).toHaveBeenCalledTimes(2);
    expect(about('Slug')).toBe('');
    wrapper.unmount();
  });

  it('says when it fails, logs the code only and keeps the content', async () => {
    manager.savePost.mockRejectedValueOnce(failure('unavailable'));
    const { wrapper, field, click } = await openFilled();
    await click('Save');
    expect(wrapper.get('[role="alert"]').text()).toBe("Couldn't save");
    expect(consoleError.mock.calls).toEqual([
      ['Could not save the post', 'unavailable'],
    ]);
    expect(field('Title').element.value).toBe('My Trip to Goa');
    expect(unload()).toBe(true);
    await click('Save');
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('runs once however often it is clicked, and stops the others', async () => {
    manager.savePost.mockReturnValue(new Promise(() => {}));
    const { wrapper, click, button } = await openFilled();
    void button('Save')?.trigger('click');
    await click('Save');
    await click('Publish');
    await click('Delete');
    expect(manager.savePost).toHaveBeenCalledOnce();
    expect(manager.deletePost).not.toHaveBeenCalled();
    expect(confirm).not.toHaveBeenCalled();
    expect(button('Save')?.attributes('aria-disabled')).toBe('true');
    wrapper.unmount();
  });

  it('leaves what is typed meanwhile unsaved', async () => {
    let finish!: () => void;
    manager.savePost.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const { wrapper, field, click } = await openFilled();
    await click('Save');
    await field('Excerpt').setValue('Sea, sand and more.');
    finish();
    await flushPromises();
    expect(unload()).toBe(true);
    expect(wrapper.get('[role="status"]').text()).not.toContain('Saved');
    await click('Save');
    expect(unload()).toBe(false);
    wrapper.unmount();
  });
});

describe('Publish', () => {
  it('saves, publishes and locks the slug', async () => {
    const { wrapper, field, button, click } = await openFilled();
    await click('Publish');
    expect(manager.publishPost).toHaveBeenCalledExactlyOnceWith('new123');
    expect(manager.savePost.mock.invocationCallOrder[0]).toBeLessThan(
      manager.publishPost.mock.invocationCallOrder[0] ?? 0,
    );
    expect(field('Slug').element.readOnly).toBe(true);
    expect(wrapper.get('[role="status"]').text()).toContain('Published');
    expect(button('Unpublish')).toBeDefined();
    expect(button('Publish')).toBeUndefined();
    expect(unload()).toBe(false);
    wrapper.unmount();
  });

  it('keeps the published slug when the title changes meanwhile', async () => {
    let finish!: () => void;
    manager.publishPost.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const { wrapper, field, click } = await openFilled();
    await click('Publish');
    await field('Title').setValue('Another title');
    finish();
    await flushPromises();
    expect(field('Slug').element.value).toBe('my-trip-to-goa');
    expect(field('Title').element.value).toBe('Another title');
    expect(unload()).toBe(true);
    wrapper.unmount();
  });

  it.each([
    ['a taken slug', () => new SlugTakenError()],
    ['a failed save', () => failure('unavailable')],
  ])('does not publish with %s', async (_, error) => {
    manager.savePost.mockRejectedValue(error());
    const { wrapper, click } = await openFilled();
    await click('Publish');
    expect(manager.publishPost).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('does not publish an invalid post', async () => {
    const { wrapper, click } = await open(null);
    await click('Publish');
    expect(manager.savePost).not.toHaveBeenCalled();
    expect(manager.publishPost).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('says when it fails, with the post still a draft', async () => {
    manager.publishPost.mockRejectedValue(failure('unavailable'));
    const { wrapper, field, click } = await openFilled();
    await click('Publish');
    expect(wrapper.get('[role="alert"]').text()).toBe("Couldn't publish");
    expect(wrapper.get('[role="status"]').text()).toContain('Draft');
    expect(field('Slug').element.readOnly).toBe(false);
    wrapper.unmount();
  });
});

describe('Unpublish', () => {
  it('makes a published post a draft with its slug still locked', async () => {
    const { wrapper, field, button, click } = await open(published);
    expect(button('Publish')).toBeUndefined();
    await click('Unpublish');
    expect(manager.unpublishPost).toHaveBeenCalledExactlyOnceWith('p1');
    expect(wrapper.get('[role="status"]').text()).toContain('Draft');
    expect(button('Unpublish')).toBeUndefined();
    expect(field('Slug').element.readOnly).toBe(true);
    wrapper.unmount();
  });

  it('says when it fails', async () => {
    manager.unpublishPost.mockRejectedValue(failure('unavailable'));
    const { wrapper, button, click } = await open(published);
    await click('Unpublish');
    expect(wrapper.get('[role="alert"]').text()).toBe("Couldn't unpublish");
    expect(button('Unpublish')).toBeDefined();
    wrapper.unmount();
  });
});

describe('Delete', () => {
  it('asks first', async () => {
    confirm.mockReturnValue(false);
    const { wrapper, router, click } = await open();
    await click('Delete');
    expect(confirm).toHaveBeenCalledExactlyOnceWith(
      "Delete this post and its images? This can't be undone.",
    );
    expect(manager.deletePost).not.toHaveBeenCalled();
    expect(router.currentRoute.value.path).toBe('/blog/manage/p1');
    wrapper.unmount();
  });

  it('deletes the post and goes to the manager without asking again', async () => {
    const { wrapper, router, field, click } = await open();
    await field('Title').setValue('Changed');
    await click('Delete');
    expect(manager.deletePost).toHaveBeenCalledExactlyOnceWith('p1');
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe('/blog/manage'),
    );
    await flushPromises();
    expect(confirm).toHaveBeenCalledOnce();
    expect(wrapper.text()).not.toContain("images couldn't be removed");
    wrapper.unmount();
  });

  it('says in the manager that images are left', async () => {
    manager.deletePost.mockResolvedValue({ imagesLeft: true });
    const { wrapper, router, click } = await open();
    await click('Delete');
    await vi.waitFor(() =>
      expect(wrapper.text()).toContain(
        "The post was deleted, but some images couldn't be removed.",
      ),
    );
    expect(router.currentRoute.value.path).toBe('/blog/manage');
    wrapper.unmount();
  });

  it('says when it fails, and stays', async () => {
    manager.deletePost.mockRejectedValue(failure('unavailable'));
    const { wrapper, router, field, click } = await open();
    await click('Delete');
    expect(wrapper.get('[role="alert"]').text()).toBe("Couldn't delete");
    expect(field('Title').element.value).toBe('My trip');
    expect(router.currentRoute.value.path).toBe('/blog/manage/p1');
    wrapper.unmount();
  });
});

describe('a session that has ended', () => {
  it.each([
    ['Save', 'savePost', draftPost],
    ['Publish', 'publishPost', draftPost],
    ['Unpublish', 'unpublishPost', published],
    ['Delete', 'deletePost', draftPost],
  ] as const)('is signed out by %s', async (label, write, post) => {
    manager[write].mockRejectedValue(failure('permission-denied'));
    const { wrapper, click } = await open(post);
    await click(label);
    expect(owner.signOut).toHaveBeenCalledOnce();
    expect(wrapper.text()).toContain('Your session has ended. Sign in again.');
    expect(consoleError).toHaveBeenCalledOnce();
    expect(consoleError.mock.lastCall?.[1]).toBe('permission-denied');
    wrapper.unmount();
  });

  it('gives the text back after the next sign-in', async () => {
    manager.savePost.mockRejectedValueOnce(failure('permission-denied'));
    const { wrapper, field, click } = await openFilled();
    await click('Save');
    expect(unload()).toBe(true);
    state.value = 'owner';
    await flushPromises();
    expect(manager.getPost).toHaveBeenCalledOnce();
    expect(field('Title').element.value).toBe('My Trip to Goa');
    expect(wrapper.text()).not.toContain('Your session has ended');
    await click('Save');
    expect(manager.savePost).toHaveBeenCalledTimes(2);
    expect(unload()).toBe(false);
    wrapper.unmount();
  });
});

describe('unsaved changes', () => {
  it('are asked about before leaving, and Cancel stays', async () => {
    const opened = await open();
    await opened.field('Excerpt').setValue('Changed');
    confirm.mockReturnValue(false);
    expect(await leave(opened)).toBe(false);
    expect(confirm).toHaveBeenCalledExactlyOnceWith(
      'You have unsaved changes. Leave anyway?',
    );
    expect(unload()).toBe(true);
    confirm.mockReturnValue(true);
    expect(await leave(opened)).toBe(true);
    opened.wrapper.unmount();
  });

  it('include the body', async () => {
    const opened = await open();
    body(opened).vm.$emit('update:modelValue', text('Changed'));
    expect(unload()).toBe(true);
    opened.wrapper.unmount();
  });

  it('are none before an edit, after a save and once it is left', async () => {
    const opened = await open();
    expect(unload()).toBe(false);
    await opened.field('Excerpt').setValue('Changed');
    await opened.click('Save');
    expect(unload()).toBe(false);
    expect(await leave(opened)).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
    expect(unload()).toBe(false);
    opened.wrapper.unmount();
  });
});

describe('the cover', () => {
  const file = new File(['photo'], 'goa.png', { type: 'image/png' });
  const blob = new Blob(['image'], { type: 'image/webp' });
  const uploaded = {
    url: 'https://img.example/goa.webp',
    path: 'blog/new123/goa.webp',
  };

  beforeEach(() => {
    resizeImage.mockResolvedValue({ blob, width: 1200, height: 800 });
    manager.uploadImage.mockResolvedValue(uploaded);
  });

  it('is resized, uploaded and described', async () => {
    const { wrapper, field, about, has, click, pick, saved } =
      await openFilled();
    expect(has('Cover image description')).toBe(false);
    await pick(file);
    expect(resizeImage).toHaveBeenCalledExactlyOnceWith(file);
    expect(manager.uploadImage).toHaveBeenCalledExactlyOnceWith('new123', blob);
    const alt = field('Cover image description');
    expect(document.activeElement).toBe(alt.element);

    await click('Save');
    expect(about('Cover image description')).toBe('Required');
    expect(manager.savePost).not.toHaveBeenCalled();

    await alt.setValue('A beach');
    await click('Save');
    expect(saved()?.cover).toEqual({
      ...uploaded,
      alt: 'A beach',
      width: 1200,
      height: 800,
    });
    wrapper.unmount();
  });

  it.each([
    ['resizing', resizeImage],
    ['uploading', manager.uploadImage],
  ])('stays as it was when %s fails', async (_, step) => {
    step.mockRejectedValue(new Error('image-too-large'));
    const { wrapper, field, pick } = await open({ ...draftPost, cover });
    await pick(file);
    expect(wrapper.get('[role="alert"]').text()).toBe(
      "Couldn't upload the image",
    );
    expect(consoleError.mock.calls).toEqual([
      ['Could not upload the cover', 'image-too-large'],
    ]);
    expect(field('Cover image description').element.value).toBe('Old cover');
    expect(wrapper.find(`img[src="${cover.url}"]`).exists()).toBe(true);
    expect(unload()).toBe(false);
    wrapper.unmount();
  });

  it('can be taken off', async () => {
    const { wrapper, click, saved } = await open({ ...draftPost, cover });
    await click('Remove cover image');
    await click('Save');
    expect(saved()?.cover).toBeNull();
    wrapper.unmount();
  });

  it('keeps the post from being deleted while it uploads', async () => {
    resizeImage.mockReturnValue(new Promise(() => {}));
    const { wrapper, click, pick } = await open();
    await pick(file);
    await pick(file);
    expect(resizeImage).toHaveBeenCalledOnce();
    await click('Delete');
    expect(manager.deletePost).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

// The page's smooth scrolling takes the wheel turns that reach the window.
// jsdom lays nothing out, so the heights are given.
describe('a long text', () => {
  it.each([
    [200, false],
    [100, true],
  ])('of %d px gives the page its wheel turns: %s', async (height, given) => {
    const { wrapper, field } = await open();
    const excerpt = field('Excerpt');
    Object.defineProperty(excerpt.element, 'scrollHeight', { value: height });
    Object.defineProperty(excerpt.element, 'clientHeight', { value: 100 });
    const onPage = vi.fn();
    window.addEventListener('wheel', onPage);
    await excerpt.trigger('wheel', { deltaY: 100 });
    window.removeEventListener('wheel', onPage);
    expect(onPage.mock.calls.length > 0).toBe(given);
    wrapper.unmount();
  });
});

describe('the body', () => {
  it('says when an image of it could not be uploaded', async () => {
    const opened = await open();
    body(opened).vm.$emit('upload-error');
    await flushPromises();
    expect(opened.wrapper.get('[role="alert"]').text()).toBe(
      "Couldn't upload the image",
    );
    body(opened).vm.$emit('update:modelValue', text('Changed'));
    await flushPromises();
    expect(opened.wrapper.find('[role="alert"]').exists()).toBe(false);
    opened.wrapper.unmount();
  });
});
