import { expect, it } from 'vitest';
import { storyInput } from '../src/features/catalog/validation.mjs';
import { storyIndex } from '../src/data/story-index';
import { isArticleUrl } from '../src/features/catalog/article.mjs';

it('accepts a preview without a full article and validates all imported destinations', () => {
  for (const story of storyIndex) expect(isArticleUrl(story.sourceUrl)).toBe(true);
  const preview = { title: 'Example', summary: 'Preview', category: 'pizza' };
  expect(storyInput.parse({ ...preview, sourceUrl: storyIndex[0].sourceUrl }).blocks).toEqual([]);
  for (const sourceUrl of [
    undefined,
    'https://morettiforni.com/',
    'https://morettiforni.com/it/news',
    'https://morettiforni.com.example.org/test',
    'http://morettiforni.com/it/news/test',
  ]) {
    expect(storyInput.safeParse({ ...preview, sourceUrl }).success).toBe(false);
  }
});
