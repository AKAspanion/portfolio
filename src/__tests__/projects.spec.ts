import { describe, expect, it } from 'vitest';

import { loadArticle } from '@/articles';
import { findProject, projectPages } from '@/projects';

describe('projectPages', () => {
  it('holds the six projects', () => {
    expect(projectPages.map((p) => p.slug)).toEqual([
      'ui-neumorphism',
      'dinos-adventure',
      'flashcards',
      'task-manager',
      'beautiful-weather',
      'splitify',
    ]);
  });

  it('keeps every summary short and every link secure', () => {
    expect(projectPages).not.toHaveLength(0);
    for (const page of projectPages) {
      expect(page.summary.length).toBeLessThanOrEqual(160);
      expect(page.links).not.toHaveLength(0);
      for (const link of page.links) expect(link.url).toMatch(/^https:\/\//);
    }
  });

  it('finds a project by its slug', () => {
    expect(findProject('flashcards')?.name).toBe('Flashcards');
  });

  it.each(['nope', 'constructor', '__proto__', ''])(
    'finds nothing for %j',
    (slug) => {
      expect(findProject(slug)).toBeUndefined();
    },
  );
});

describe('loadArticle', () => {
  it.each(['nope', 'constructor'])('rejects %s, naming it', async (slug) => {
    await expect(loadArticle(slug)).rejects.toThrow(slug);
  });
});
