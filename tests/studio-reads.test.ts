// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('../src/services/http', () => ({ publicHttp: { get } }));
import { staffApi } from '../src/services/studio';

describe('Studio read scheduling', () => {
  it('limits concurrent requests and releases a slot after each response', async () => {
    const resolve: Array<(value: { data: { items: never[] } }) => void> = [];
    get.mockImplementation(() => new Promise((done) => resolve.push(done)));
    const api = staffApi('staff');
    const requests = [api.list('shops'), api.list('stories'), api.list('requests')];
    expect(get).toHaveBeenCalledTimes(2);
    resolve[0]({ data: { items: [] } });
    await vi.waitFor(() => expect(get).toHaveBeenCalledTimes(3));
    resolve[1]({ data: { items: [] } });
    resolve[2]({ data: { items: [] } });
    await expect(Promise.all(requests)).resolves.toEqual([[], [], []]);
  });
});
