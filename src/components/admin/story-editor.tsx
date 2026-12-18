'use client';
import { ImageUpload } from './image-upload';

import { useRef, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { isArticleUrl } from '../../features/catalog/article.mjs';
import {
  apiError,
  draftPath,
  type Draft,
  type StoryDraft,
  type Block,
  type Language,
  type Save,
  type StaffApi,
  type Story,
} from '../../services/studio';
import { SavedPreview } from './saved-preview';
import styles from '../../screens/admin.module.css';
import {
  Field,
  LanguageToggle,
  Preview,
  Visibility,
  languages,
  languageNames,
  slugify,
} from './fields';

export type StoryGroup = { slug: string; versions: Story[] };
type StoryDetail = Story & { blocks: Block[] };

type EditorProps = {
  api: StaffApi;
  save: Save;
  busy: boolean;
  onSaved: (story: StoryGroup) => void;
};

export function LoadStoryEditor({ group, ...props }: EditorProps & { group: StoryGroup }) {
  const result = useQuery({
    queryKey: ['studio', 'story', group.slug],
    queryFn: ({ signal }) => props.api.storyEditor(group.slug, signal),
    retry: false,
  });
  if (result.isError && !result.data)
    return (
      <p role="alert" className={styles.panel}>
        {apiError(result.error)} <button onClick={() => result.refetch()}>Retry</button>
      </p>
    );
  if (!result.data)
    return (
      <p role="status" className={styles.panel}>
        Loading story…
      </p>
    );
  return <StoryEditor {...props} slug={group.slug} versions={result.data.versions} />;
}

export function StoryEditor({
  slug,
  versions = [],
  api,
  save,
  busy,
  onSaved,
}: EditorProps & {
  slug?: string;
  versions?: StoryDetail[];
}) {
  const [language, setLanguage] = useState<Language>(
    versions.some((story) => story.language === 'it') ? 'it' : (versions[0]?.language ?? 'it'),
  );
  const [enabled, setEnabled] = useState({
    it: !slug || versions.some((story) => story.language === 'it'),
    en: versions.some((story) => story.language === 'en'),
  });

  const [revisions, setRevisions] = useState(
    () =>
      Object.fromEntries(
        versions.map((version) => [version.language, version.draftRevision]),
      ) as Partial<Record<Language, string>>,
  );
  const [visibility, setVisibility] = useState(
    () =>
      Object.fromEntries(versions.map((version) => [version.language, version.visible])) as Partial<
        Record<Language, boolean>
      >,
  );
  const [preview, setPreview] = useState<{ draft: Draft<StoryDetail>; language: Language }>();
  const [savingImage, setSavingImage] = useState(false);
  const savedPayloads = useRef<Partial<Record<Language, StoryDetail>>>(
    Object.fromEntries(
      versions.map((version) => [
        version.language,
        Object.fromEntries(Object.entries(version).filter(([, value]) => value != null)),
      ]),
    ),
  );
  const path = slug ? draftPath('story', slug, language) : undefined;
  const revision = revisions[language];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    for (const locale of languages) {
      if (enabled[locale] && !isArticleUrl(text(locale + '.sourceUrl'))) {
        setLanguage(locale);
        const field = event.currentTarget.querySelector<HTMLInputElement>(
          `[name="${locale}.sourceUrl"]`,
        );
        requestAnimationFrame(() => {
          field?.focus();
          field?.reportValidity();
        });
        return;
      }
    }
    const translations = Object.fromEntries(
      languages
        .filter((locale) => enabled[locale])
        .map((locale) => {
          const field = (name: string) => text(`${locale}.${name}`);
          return [
            locale,
            {
              revision: revisions[locale] ?? null,
              payload: {
                title: field('title'),
                summary: field('summary'),
                category: field('category'),
                coverImageUrl: field('coverImageUrl') || undefined,
                coverImageAlt: field('coverImageAlt') || undefined,
                sourceUrl: field('sourceUrl'),
                blocks: savedPayloads.current[locale]?.blocks ?? [],
              },
            },
          ];
        }),
    );
    const key = slug ?? (text('slug') || slugify(text('it.title') || text('en.title')));
    void save(async () => {
      const saved = await api.write<StoryDraft[]>(
        'put',
        `story-drafts/${encodeURIComponent(key)}`,
        {
          ...translations,
          newRecord: !slug,
        },
      );
      setRevisions(Object.fromEntries(saved.map((draft) => [draft.language, draft.revision])));
      for (const draft of saved) {
        savedPayloads.current[draft.language] = draft.payload;
      }
      if (!slug)
        onSaved({
          slug: key,
          versions: saved.map((draft) => ({
            ...draft.payload,
            slug: key,
            language: draft.language,
            visible: false,
          })),
        });
    }, 'Story draft saved.');
  }

  return (
    <section className={styles.panel}>
      {preview && (
        <SavedPreview
          snapshot={{ kind: 'story', ...preview }}
          onClose={() => setPreview(undefined)}
        />
      )}
      <div className={styles.heading}>
        <h2>{slug ? 'Edit story' : 'New story'}</h2>
        {slug && <Visibility visible={Boolean(visibility[language])} />}
        {revision && (
          <span className={styles.badge}>
            {visibility[language] ? 'Unpublished changes' : 'Saved draft'}
          </span>
        )}
      </div>
      <form onSubmit={submit} noValidate>
        <fieldset disabled={busy || savingImage}>
          <label>
            Shared slug
            <input
              name="slug"
              defaultValue={slug}
              readOnly={Boolean(slug)}
              placeholder="Generated from the title if left blank"
            />
          </label>
          <LanguageToggle language={language} onChange={setLanguage} />
          {languages.map((locale) => {
            const story = versions.find((version) => version.language === locale);
            return (
              <div key={locale} hidden={locale !== language} lang={locale}>
                {enabled[locale] ? (
                  <>
                    <StoryVersionEditor
                      language={locale}
                      story={story}
                      api={api}
                      onUploadBusyChange={setSavingImage}
                      canUpload={Boolean(slug && savedPayloads.current[locale])}
                      onImageSaved={async (image) => {
                        const payload = savedPayloads.current[locale];
                        if (!slug || !payload)
                          throw new Error('Save this story version before uploading an image.');
                        const updated = { ...payload, coverImageUrl: image.url };
                        setSavingImage(true);
                        try {
                          const draft = await api.write<StoryDraft>(
                            'put',
                            draftPath('story', slug, locale),
                            {
                              payload: updated,
                              revision: revisions[locale] ?? null,
                              newRecord: false,
                            },
                          );
                          savedPayloads.current[locale] = draft.payload;
                          setRevisions((current) => ({ ...current, [locale]: draft.revision }));
                        } finally {
                          setSavingImage(false);
                        }
                      }}
                    />
                    {!story && (
                      <button
                        type="button"
                        className={styles.back}
                        onClick={() => setEnabled({ ...enabled, [locale]: false })}
                      >
                        Discard unsaved {languageNames[locale]} version
                      </button>
                    )}
                  </>
                ) : (
                  <div className={styles.notice}>
                    <p>No {languageNames[locale]} version yet.</p>
                    <button
                      className={styles.primary}
                      type="button"
                      onClick={() => setEnabled({ ...enabled, [locale]: true })}
                    >
                      Add {languageNames[locale]} version
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          <div className={styles.actions}>
            <button className={styles.primary} type="submit">
              Save draft
            </button>
            {path && revision && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    void save(async () => {
                      const draft = await api.draft<StoryDetail>(path);
                      if (draft.revision !== revision)
                        throw new Error('The draft changed. Reopen the story to preview it.');
                      setPreview({ draft, language });
                    }, 'Saved preview loaded.')
                  }
                >
                  Preview saved · {language.toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void save(async () => {
                      await api.write('post', path, { revision });
                      setRevisions((current) => ({ ...current, [language]: undefined }));
                      setVisibility((current) => ({ ...current, [language]: true }));
                    }, 'Story version published.')
                  }
                >
                  Publish saved draft · {language.toUpperCase()}
                </button>
              </>
            )}
            {slug && visibility[language] && (
              <button
                type="button"
                onClick={() =>
                  void save(async () => {
                    await api.write(
                      'post',
                      `stories/${language}/${encodeURIComponent(slug)}/withdraw`,
                      {},
                    );
                    setVisibility((current) => ({ ...current, [language]: false }));
                  }, 'Story version unpublished.')
                }
              >
                Unpublish · {language.toUpperCase()}
              </button>
            )}
          </div>
        </fieldset>
      </form>
    </section>
  );
}

function StoryVersionEditor({
  story,
  language,
  api,
  canUpload,
  onImageSaved,
  onUploadBusyChange,
}: {
  story?: StoryDetail;
  language: Language;
  api: StaffApi;
  canUpload: boolean;
  onUploadBusyChange: (busy: boolean) => void;
  onImageSaved: (image: { url: string; width: number; height: number }) => Promise<void>;
}) {
  const field = (name: string) => `${language}.${name}`;
  const category = story?.category ?? '#RoadToSmartBaking';
  const storyCategories = ['pizza', 'bakery', 'people'];
  const [title, setTitle] = useState(story?.title ?? '');
  const [summary, setSummary] = useState(story?.summary ?? '');
  const [cover, setCover] = useState(story?.coverImageUrl ?? '');
  const [sourceUrl, setSourceUrl] = useState(story?.sourceUrl ?? '');
  return (
    <>
      <div className={styles.heading}>
        <h3>{languageNames[language]} content</h3>
      </div>
      <Field name={field('title')} label="Title">
        <input
          name={field('title')}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
        />
      </Field>
      <Field name={field('category')} label="Category">
        <select name={field('category')} defaultValue={category}>
          {!storyCategories.includes(category) && (
            <option value={category}>Automatic ({category})</option>
          )}
          <option value="pizza">Pizza</option>
          <option value="bakery">Bakery</option>
          <option value="people">People</option>
        </select>
      </Field>
      <Field name={field('summary')} label="Preview summary">
        <textarea
          name={field('summary')}
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
          required
        />
      </Field>
      <Field name={field('coverImageUrl')} label="Cover image URL or bundled path">
        <input
          name={field('coverImageUrl')}
          value={cover}
          onChange={(event) => setCover(event.target.value)}
        />
      </Field>
      <ImageUpload
        api={api}
        disabled={!canUpload}
        onBusyChange={onUploadBusyChange}
        onUploaded={async (image) => {
          setCover(image.url);
          await onImageSaved(image);
        }}
      />
      <Field
        name={field('coverImageAlt')}
        label="Cover image alt text"
        value={story?.coverImageAlt}
      />
      <Field name={field('sourceUrl')} label="Moretti Forni article URL (required)">
        <input
          type="url"
          required
          name={field('sourceUrl')}
          value={sourceUrl}
          placeholder="https://morettiforni.com/it/news/…"
          onChange={(event) => setSourceUrl(event.target.value)}
        />
      </Field>
      {sourceUrl && !isArticleUrl(sourceUrl) && (
        <p role="alert">Use the HTTPS link to this article on morettiforni.com.</p>
      )}
      <Preview image={cover} alt={story?.coverImageAlt} title={title || 'Story title'}>
        <p>{summary}</p>
        {isArticleUrl(sourceUrl) && (
          <a href={sourceUrl} target="_blank" rel="noreferrer">
            Read more on Moretti Forni ↗
          </a>
        )}
      </Preview>
    </>
  );
}
