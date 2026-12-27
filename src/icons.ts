import {
  mdiAndroid,
  mdiArrowBottomLeft,
  mdiBookOpenPageVariantOutline,
  mdiChevronLeft,
  mdiCodeBlockBraces,
  mdiCodeTags,
  mdiEmailOutline,
  mdiFacebook,
  mdiFirebase,
  mdiFormatBold,
  mdiFormatHeader2,
  mdiFormatHeader3,
  mdiFormatItalic,
  mdiFormatListBulleted,
  mdiFormatListNumbered,
  mdiFormatParagraph,
  mdiFormatQuoteClose,
  mdiFormatStrikethrough,
  mdiGithub,
  mdiGooglePlay,
  mdiImageOutline,
  mdiInstagram,
  mdiJquery,
  mdiLink,
  mdiLinkedin,
  mdiMinus,
  mdiMoonWaningCrescent,
  mdiNodejs,
  mdiNotebookMultiple,
  mdiNpm,
  mdiOpenInNew,
  mdiReact,
  mdiRedo,
  mdiUndo,
  mdiVuejs,
  mdiVuetify,
  mdiWhiteBalanceSunny,
  mdiYoutube,
} from '@mdi/js';

import type { ProjectLink } from '@/projects';

/** The icon of each kind of link on a project page. */
export const projectLinkIcons: Record<ProjectLink['kind'], string> = {
  live: mdiOpenInNew,
  source: mdiGithub,
  play: mdiGooglePlay,
  npm: mdiNpm,
  docs: mdiBookOpenPageVariantOutline,
};

export const icons = {
  arrowBottomLeft: mdiArrowBottomLeft,
  chevronLeft: mdiChevronLeft,
  email: mdiEmailOutline,
  moon: mdiMoonWaningCrescent,
  sun: mdiWhiteBalanceSunny,
};

/** The buttons of the post editor's toolbar, by their toolbar.* i18n key. */
export const toolbarIcons = {
  paragraph: mdiFormatParagraph,
  h2: mdiFormatHeader2,
  h3: mdiFormatHeader3,
  bold: mdiFormatBold,
  italic: mdiFormatItalic,
  strike: mdiFormatStrikethrough,
  code: mdiCodeTags,
  link: mdiLink,
  'bullet-list': mdiFormatListBulleted,
  'ordered-list': mdiFormatListNumbered,
  quote: mdiFormatQuoteClose,
  'code-block': mdiCodeBlockBraces,
  image: mdiImageOutline,
  rule: mdiMinus,
  youtube: mdiYoutube,
  undo: mdiUndo,
  redo: mdiRedo,
};

const socialBrands: Record<string, { icon: string; color: string }> = {
  github: { icon: mdiGithub, color: '#181717' },
  linkedin: { icon: mdiLinkedin, color: '#0077B5' },
  instagram: { icon: mdiInstagram, color: '#E4405F' },
  facebook: { icon: mdiFacebook, color: '#1877F2' },
};

/**
 * Icon and brand colour for a social profile, from its URL's domain (link
 * names are translated, so they can't be used as keys).
 */
export function socialBrand(
  url: string,
): { icon: string; color: string } | undefined {
  const host = new URL(url).hostname.replace(/^www\./, '');
  return socialBrands[host.split('.')[0] ?? ''];
}

/** Icons that projects.json may refer to by MDI name. */
const projectIcons: Record<string, string> = {
  android: mdiAndroid,
  firebase: mdiFirebase,
  jquery: mdiJquery,
  nodejs: mdiNodejs,
  'notebook-multiple': mdiNotebookMultiple,
  react: mdiReact,
  vuejs: mdiVuejs,
  vuetify: mdiVuetify,
};

/** Resolves a project tag icon to an SVG path; raw paths pass through. */
export function projectIcon(icon: string): string | undefined {
  return icon.startsWith('M') ? icon : projectIcons[icon];
}
