// What a post's body can hold: the editor and renderPost() share it.
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { Image } from '@tiptap/extension-image';
import { Youtube } from '@tiptap/extension-youtube';
import { StarterKit } from '@tiptap/starter-kit';
import type { Extensions } from '@tiptap/vue-3';
import { common, createLowlight } from 'lowlight';

import { httpsUrl } from '@/util/seo';

export const LINK_PROTOCOLS = ['https:', 'http:', 'mailto:'] as const;

export const lowlight = createLowlight(common);

/** The address in its normal form, or null when a link can't go there. */
export function linkUrl(href: unknown): string | null {
  if (typeof href !== 'string' || !URL.canParse(href)) return null;
  const url = new URL(href);
  return LINK_PROTOCOLS.some((protocol) => protocol === url.protocol)
    ? url.href
    : null;
}

const YOUTUBE_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
];

/** The id of the video at a youtube.com or youtu.be address, or null. */
export function youtubeVideoId(address: unknown): string | null {
  if (typeof address !== 'string' || !URL.canParse(address)) return null;
  const url = new URL(address);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  let id: string | null | undefined;
  if (url.hostname === 'youtu.be') {
    id = url.pathname.slice(1);
  } else if (YOUTUBE_HOSTS.includes(url.hostname)) {
    id =
      url.pathname === '/watch'
        ? url.searchParams.get('v')
        : /^\/(?:embed|shorts|live|v)\/([^/]+)$/.exec(url.pathname)?.[1];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

/** An image with its size, alt text and caption. */
const Figure = Image.extend({
  name: 'figure',

  addAttributes() {
    const image = (name: string) => ({
      default: null,
      parseHTML: (element: HTMLElement) =>
        element.querySelector('img')?.getAttribute(name) ?? null,
    });
    const size = (name: 'width' | 'height') => ({
      default: null,
      parseHTML: (element: HTMLElement) =>
        Number(element.querySelector('img')?.getAttribute(name)) || null,
    });
    return {
      src: image('src'),
      alt: { ...image('alt'), default: '' },
      caption: {
        default: '',
        parseHTML: (element: HTMLElement) =>
          element.querySelector('figcaption')?.textContent ?? '',
      },
      width: size('width'),
      height: size('height'),
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure',
        getAttrs: (element) =>
          httpsUrl(element.querySelector('img')?.getAttribute('src'))
            ? null
            : false,
      },
    ];
  },

  renderHTML({ node }) {
    const { src, alt, caption, width, height } = node.attrs;
    const image = ['img', { src, alt, width, height, loading: 'lazy' }];
    return caption
      ? ['figure', image, ['figcaption', String(caption)]]
      : ['figure', image];
  },

  // Image's own command and ![](…) shortcut would insert one with no size.
  addCommands: () => ({}),
  addInputRules: () => [],
});

export const postExtensions: Extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    link: {
      openOnClick: false,
      defaultProtocol: 'https',
      isAllowedUri: (url) => linkUrl(url) !== null,
      HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
    },
    codeBlock: false,
    underline: false,
  }),
  CodeBlockLowlight.configure({ lowlight }),
  Figure,
  Youtube.configure({
    nocookie: true,
    // A pasted address stays a link: a video is added from the toolbar, which
    // can refuse an address renderPost() would drop.
    addPasteHandler: false,
    // The iframe's name for screen readers.
    HTMLAttributes: { title: 'YouTube', loading: 'lazy' },
  }),
];
