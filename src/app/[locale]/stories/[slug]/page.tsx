import { notFound, redirect } from 'next/navigation';
import { isArticleUrl } from '../../../../features/catalog/article.mjs';
import { getStory } from '../../../../server/services/public-catalog';

export const dynamic = 'force-dynamic';

// Preserve links shared before stories moved to Moretti Forni.
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const story = await getStory(slug, locale);
  if (!isArticleUrl(story.sourceUrl)) notFound();
  redirect(story.sourceUrl);
}
