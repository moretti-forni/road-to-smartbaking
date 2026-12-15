import { expect, it, vi } from 'vitest';
import { getShop, listShops, listStaffShops } from '../src/server/repositories/catalog.mjs';
import { restaurants } from '../src/data/restaurants';

it('keeps oven assignments out of public queries and bundled shops', async () => {
  const query = vi
    .fn<(sql: string) => Promise<{ rows: never[] }>>()
    .mockResolvedValue({ rows: [] });
  const page = { limit: 10, offset: 0 };
  await listShops({ query }, { ...page, q: null, category: null });
  await getShop({ query }, 'fico');
  for (const [sql] of query.mock.calls) {
    expect(sql).not.toMatch(/oven|select\s+\*/i);
  }
  for (const shop of restaurants) expect(shop).not.toHaveProperty('oven');
  await listStaffShops({ query }, page);
  expect(query.mock.calls.at(-1)?.[0]).toContain('oven_model AS oven');
});
