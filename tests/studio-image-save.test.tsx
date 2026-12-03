import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ShopEditor } from '../src/components/admin/shop-editor';
import { StoryEditor } from '../src/components/admin/story-editor';
import type { Shop, StaffApi } from '../src/services/studio';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function apiForUpload() {
  vi.stubGlobal('React', React);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  const write = vi.fn(
    async (
      _method: string,
      path: string,
      data: { payload: Record<string, unknown>; revision: string | null },
    ) => {
      if (path === 'media/uploads')
        return { url: 'https://storage.example', fields: {}, key: 'key' };
      if (path === 'media/complete')
        return { url: 'https://storage.example/image.webp', width: 800, height: 400 };
      return { payload: data.payload, revision: 'new-revision' };
    },
  );
  return { write, api: { write } as unknown as StaffApi };
}

function upload() {
  fireEvent.change(screen.getAllByLabelText('Upload image')[0], {
    target: { files: [new File(['image'], 'photo.jpg', { type: 'image/jpeg' })] },
  });
}

it('saves only the uploaded shop image, leaving edited text unsaved', async () => {
  const { api, write } = apiForUpload();
  const shop = {
    id: '1',
    slug: 'test',
    name: 'Saved shop',
    category: 'pizza',
    address: 'Street',
    city: 'Rome',
    country: 'Italy',
    latitude: 0,
    longitude: 0,
    descriptionIt: null,
    descriptionEn: null,
    oven: null,
    website: null,
    imageUrl: null,
    imageAltIt: null,
    imageAltEn: null,
    visible: true,
  } as Shop;
  render(<ShopEditor shop={shop} api={api} save={vi.fn()} busy={false} onSaved={vi.fn()} />);
  fireEvent.change(screen.getByLabelText('Shop name'), { target: { value: 'Unsaved name' } });
  upload();
  await waitFor(() => expect(write).toHaveBeenCalledTimes(3));
  const [, path, data] = write.mock.calls[2];
  expect(path).toBe('drafts/shop/test/shared');
  expect(data.payload.name).toBe('Saved shop');
  expect(data.payload.imageUrl).toBe('https://storage.example/image.webp');
  expect(data.revision).toBeNull();
});

it('saves only the uploaded story cover, leaving edited text unsaved', async () => {
  const { api, write } = apiForUpload();
  const story = {
    slug: 'test',
    language: 'it' as const,
    title: 'Saved title',
    summary: 'Saved summary',
    category: 'pizza',
    coverImageUrl: null,
    coverImageAlt: null,
    sourceUrl: null,
    sourcePublishedAt: null,
    visible: true,
    blocks: [{ type: 'paragraph' as const, text: 'Saved text' }],
  };
  render(
    <StoryEditor
      slug="test"
      versions={[story]}
      api={api}
      save={vi.fn()}
      busy={false}
      onSaved={vi.fn()}
    />,
  );
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Unsaved title' } });
  upload();
  await waitFor(() => expect(write).toHaveBeenCalledTimes(3));
  const [, path, data] = write.mock.calls[2];
  expect(path).toBe('drafts/story/test/it');
  expect(data.payload.title).toBe('Saved title');
  expect(data.payload.coverImageUrl).toBe('https://storage.example/image.webp');
  expect(data.revision).toBeNull();
});

it('adds an uploaded article image to the saved blocks without saving edited text', async () => {
  const { api, write } = apiForUpload();
  const story = {
    slug: 'test',
    language: 'it' as const,
    title: 'Saved title',
    summary: 'Saved summary',
    category: 'pizza',
    coverImageUrl: null,
    coverImageAlt: null,
    sourceUrl: null,
    sourcePublishedAt: null,
    visible: true,
    blocks: [{ type: 'paragraph' as const, text: 'Saved text' }],
  };
  render(
    <StoryEditor
      slug="test"
      versions={[story]}
      api={api}
      save={vi.fn()}
      busy={false}
      onSaved={vi.fn()}
    />,
  );
  fireEvent.change(screen.getByLabelText('Paragraph text'), { target: { value: 'Unsaved text' } });
  fireEvent.click(screen.getByRole('button', { name: 'image' }));
  fireEvent.change(screen.getAllByLabelText('Upload image')[1], {
    target: { files: [new File(['image'], 'photo.jpg', { type: 'image/jpeg' })] },
  });
  await waitFor(() => expect(write).toHaveBeenCalledTimes(3));
  const [, , data] = write.mock.calls[2];
  expect(data.payload.blocks).toEqual([
    { type: 'paragraph', text: 'Saved text' },
    { type: 'image', image: 'https://storage.example/image.webp', alt: '', aspectRatio: 2 },
  ]);
});
