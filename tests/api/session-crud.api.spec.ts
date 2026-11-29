import { test, expect } from '../../fixtures/chatbot.fixture';
import { request as pwRequest, type APIRequestContext } from '@playwright/test';
import { ChatApi } from '../../utils/api-client';
import { HistorySchema } from '../../utils/schemas';
import { BASE_URL } from '../../utils/env';

// Serial mode: the steps depend on each other (create -> read -> update -> delete).
test.describe.configure({ mode: 'serial' });

test.describe('Session lifecycle (GET / PUT / DELETE)', { tag: '@api' }, () => {
  let ctx: APIRequestContext;
  let api: ChatApi;
  const sessionId = `crud-${Date.now()}`;

  // beforeAll / afterAll run once for the whole describe block.
  test.beforeAll(async () => {
    ctx = await pwRequest.newContext({ baseURL: BASE_URL });
    api = new ChatApi(ctx);
    await api.login();
    await api.chat('Hello', sessionId); // POST creates the session
  });
  test.afterAll(async () => ctx.dispose());

  test('API-020 GET history returns both turns in order', async () => {
    const res = await api.get(`/api/sessions/${sessionId}/history`);
    expect(res.status()).toBe(200);
    const body = HistorySchema.parse(await res.json());
    expect(body.messages.map((m) => m.role)).toEqual(['user', 'bot']);
  });

  test('API-021 PUT renames the session', async () => {
    const res = await api.put(`/api/sessions/${sessionId}`, { title: 'Pricing questions' });
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ title: 'Pricing questions' });
  });

  test('API-022 PUT with an invalid title returns 400', async () => {
    expect((await api.put(`/api/sessions/${sessionId}`, { title: '' })).status()).toBe(400);
  });

  test('API-023 DELETE clears history and returns 204', async () => {
    expect((await api.delete(`/api/sessions/${sessionId}/history`)).status()).toBe(204);
    const body = HistorySchema.parse(await (await api.get(`/api/sessions/${sessionId}/history`)).json());
    expect(body.messages).toHaveLength(0);
  });

  test('API-024 unknown session returns 404', async () => {
    expect((await api.get('/api/sessions/does-not-exist/history')).status()).toBe(404);
  });
});
