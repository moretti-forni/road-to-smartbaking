import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { isArticleUrl } from '../features/catalog/article.mjs';
import type { StorySummary } from '../data/story-index';

export function ArticleLink({
  story,
  children,
  className,
}: {
  story: StorySummary;
  children: ReactNode;
  className: string;
}) {
  const { t } = useTranslation();
  if (!isArticleUrl(story.sourceUrl)) return <div className={className}>{children}</div>;
  return (
    <a
      className={className}
      href={story.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('source') + ' · ' + story.title}
    >
      {children}
    </a>
  );
}
