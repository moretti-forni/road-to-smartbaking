'use client';

import { ArticleLink } from '../components/article-link';
import Link from 'next/link';
import { useState } from 'react';
import { CategoryIcon, categoryColors } from './category-icon';
import { useParams } from 'next/navigation';
import { ArrowUpRight, Clock3, Heart, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { imageUrl, storyCategory, type StorySummary } from '../data/story-index';
import { shopImage, type Restaurant } from '../data/restaurants';
import { useSaved } from './providers';
import styles from './cards.module.css';

export function SaveButton({ id, label }: { id: string; label: string }) {
  const { ids, toggle, ready } = useSaved();
  const { t } = useTranslation();
  const saved = ids.includes(id);
  return (
    <button
      className={`icon-button save-button ${saved ? 'is-saved' : ''}`}
      disabled={!ready}
      aria-label={`${t(saved ? 'unsave' : 'save')}: ${label}`}
      aria-pressed={saved}
      onClick={() => toggle(id)}
    >
      <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
    </button>
  );
}
export function RestaurantCard({
  restaurant,
  selected,
  onSelect,
  distance,
}: {
  restaurant: Restaurant;
  selected?: boolean;
  onSelect?: () => void;
  distance?: number;
}) {
  const { locale } = useParams<{ locale: string; slug: string }>();
  const { t } = useTranslation();
  const [imageFailed, setImageFailed] = useState(false);
  const hasPage = restaurant.hasPage !== false;
  const hasImage = Boolean(restaurant.image) && !imageFailed;
  return (
    <article
      id={`venue-${restaurant.id}`}
      className={`${styles.card} ${!hasImage ? styles.noPhoto : ''} ${selected ? styles.selected : ''}`}
      onMouseEnter={onSelect}
      onFocus={onSelect}
    >
      {hasPage && (
        <Link
          className={styles.cardLink}
          href={`/${locale}/restaurants/${restaurant.id}`}
          aria-label={restaurant.name}
        />
      )}
      {hasImage && (
        <div className={styles.imageWrap}>
          {restaurant.image && (
            <img
              ref={(image) => {
                if (image?.complete && image.naturalWidth === 0) setImageFailed(true);
              }}
              onError={() => setImageFailed(true)}
              src={shopImage(restaurant.image, 'cards')}
              alt={
                restaurant.imageAlt?.[locale === 'en' ? 'en' : 'it'] ??
                `${restaurant.name} · #RoadToSmartBaking`
              }
              loading="lazy"
              width="600"
              height="400"
            />
          )}
          <span className={styles.imageTag}>#RoadToSmartBaking</span>
          <SaveButton id={restaurant.id} label={restaurant.name} />
        </div>
      )}
      {!hasImage && <SaveButton id={restaurant.id} label={restaurant.name} />}
      <div className={styles.body}>
        <div className={styles.metadata}>
          <span style={{ color: categoryColors[restaurant.kind] }}>
            <CategoryIcon kind={restaurant.kind} />
            {t(restaurant.kind)}
          </span>
        </div>
        <h3 title={restaurant.name}>{restaurant.name}</h3>
        <a
          className={hasPage ? styles.location : `${styles.location} ${styles.directionsOnly}`}
          href={restaurant.mapsUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`${t('directions')}: ${restaurant.name}`}
        >
          <span className={styles.locationDetails}>
            <span className={styles.locationText}>
              <MapPin size={14} />
              {restaurant.city}
            </span>
            {distance !== undefined && (
              <span className={styles.distance}>
                {distance.toFixed(1)} {t('km')}
              </span>
            )}
          </span>
          {!hasPage && <span className={styles.directions}>{t('directions')}</span>}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
export function StoryCard({ story }: { story: StorySummary }) {
  const { t } = useTranslation();
  return (
    <article className={styles.story}>
      <SaveButton id={`story:${story.slug}`} label={story.title} />
      <ArticleLink story={story} className={styles.storyContent}>
        <div className={styles.storyImage}>
          {story.cover.image && (
            <img src={imageUrl(story.cover.image)} alt="" loading="lazy" width="600" height="400" />
          )}
          <span className={styles.storyArrow}>
            <ArrowUpRight size={22} />
          </span>
        </div>
        <div className={styles.storyBody}>
          <div className={styles.metadata}>
            <span>{t(storyCategory(story))}</span>
            {story.readMinutes > 0 && (
              <span>
                <Clock3 size={13} />
                {story.readMinutes} {t('read')}
              </span>
            )}
          </div>
          <h3 lang={story.language}>{story.title}</h3>
          <p lang={story.language}>{story.summary}</p>
          <span className={styles.articleLink}>
            {t('source')} <ArrowUpRight size={16} aria-hidden="true" />
          </span>
        </div>
      </ArticleLink>
    </article>
  );
}
