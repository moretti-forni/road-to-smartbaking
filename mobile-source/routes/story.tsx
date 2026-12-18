import { redirectDocument } from 'react-router';
import { isArticleUrl } from '../features/catalog/article.mjs';
import { fetchStory } from '../services/catalog';
import type { Route } from './+types/story';

export async function clientLoader({ params, request }: Route.ClientLoaderArgs) {
  if (!params.slug) throw new Response('Not found', { status: 404 });
  const story = await fetchStory(params.slug, params.locale, request.signal);
  if (!isArticleUrl(story.sourceUrl)) throw new Response('Not found', { status: 404 });
  return redirectDocument(story.sourceUrl);
}

export default function StoryRedirect() {
  return null;
}
