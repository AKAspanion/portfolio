import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';
import { createMemoryHistory } from 'vue-router';

import en from '@/assets/i18n/en/lang.json';
import hi from '@/assets/i18n/hi/lang.json';
import { content, type NavItem } from '@/content';
import { projectIcon, socialBrand } from '@/icons';
import { makeRouter } from '@/router';

const publicFile = (path: string) =>
  existsSync(resolve(__dirname, '../../public', path));

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? keys(v as object, `${prefix}${k}.`)
      : [`${prefix}${k}`],
  );
}

const SECTIONS = [
  'home',
  'about',
  'projects',
  'skills',
  'experience',
  'contact',
];
const router = makeRouter(createMemoryHistory());

/** A known section of the home page, or a route that isn't the 404. */
function leadsSomewhere({ domId, route }: Partial<NavItem>) {
  if (route === undefined) return SECTIONS.includes(domId ?? '');
  const { name } = router.resolve(route);
  return !!name && name !== 'not-found';
}

describe('nav check', () => {
  it('fails an item that leads nowhere', () => {
    expect(leadsSomewhere({ route: '/nope' })).toBe(false);
    expect(leadsSomewhere({ domId: 'nope' })).toBe(false);
    expect(leadsSomewhere({})).toBe(false);
  });
});

describe('translations', () => {
  it('Hindi has exactly the English keys', () => {
    expect(keys(hi).sort()).toEqual(keys(en).sort());
  });
});

describe.each(Object.entries(content))('content (%s)', (locale, data) => {
  it('has the same number of items as English', () => {
    for (const key of Object.keys(data) as (keyof typeof data)[]) {
      expect(data[key], `${locale}.${key}`).toHaveLength(
        content.en[key].length,
      );
    }
  });

  it('every project has its images and resolvable tag icons', () => {
    for (const project of data.projects) {
      expect(publicFile(`images/${project.img}.webp`), project.img).toBe(true);
      expect(
        publicFile(`images/ss/${project.img}.webp`),
        `ss/${project.img}`,
      ).toBe(true);
      expect(project.link).toMatch(/^https:\/\//);
      for (const tag of project.icons) {
        expect(
          projectIcon(tag.icon),
          `${project.name}: ${tag.icon}`,
        ).toBeTruthy();
      }
    }
  });

  it('every job has its logo and an https link', () => {
    for (const job of data.experience) {
      expect(publicFile(`images/${job.img}.webp`), job.img).toBe(true);
      expect(job.link).toMatch(/^https:\/\//);
    }
  });

  it('every skill has its icon', () => {
    for (const skill of data.skills) {
      expect(publicFile(`images/icons/${skill.icon}.svg`), skill.icon).toBe(
        true,
      );
    }
  });

  it('every social link has an icon and an https url', () => {
    for (const link of data.social) {
      expect(socialBrand(link.url), link.name).toBeTruthy();
      expect(link.url).toMatch(/^https:\/\//);
    }
  });

  it('nav items point at a home section or a page', () => {
    for (const item of data.nav) {
      expect(leadsSomewhere(item), item.name).toBe(true);
    }
    expect(data.nav.map((item) => item.route)).toContain('/blog');
  });

  it('has a menu item for the about section, after home', () => {
    expect(data.nav.map((item) => item.domId).slice(0, 3)).toEqual([
      'home',
      'about',
      'projects',
    ]);
    expect(new Set(data.nav.map((item) => item.id)).size).toBe(data.nav.length);
  });
});
