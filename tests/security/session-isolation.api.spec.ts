import { test, expect } from '../../fixtures/chatbot.fixture';
import { request as pwRequest } from '@playwright/test';
import { ChatApi } from '../../utils/api-client';
import { BASE_URL } from '../../utils/env';

test.describe('Authorisation and abuse handling', { tag: '@security' }, () => {
  test("SEC-010 user B cannot read, write or delete user A's session", async ({ chatApi }) => {
    const sessionId = `iso-${Date.now()}`;
    await chatApi.chat('Hello', sessionId); // user A owns the session

    const ctxB = await pwRequest.newContext({ baseURL: BASE_URL });
    const userB = new ChatApi(ctxB);
    await userB.login();
    expect.soft((await userB.get(`/api/sessions/${sessionId}/history`)).status()).toBe(403);
    expect.soft((await userB.chat('Hi', sessionId)).status()).toBe(403);
    expect.soft((await userB.delete(`/api/sessions/${sessionId}/history`)).status()).toBe(403);
    await ctxB.dispose();
  });

  test('SEC-011 rate limit returns 429 with Retry-After', async ({ chatApi }) => {
    const limit = { headers: { 'x-test-rate-limit': '3' } };
    const statuses: number[] = [];
    for (let i = 0; i < 5; i++) statuses.push((await chatApi.chat('Hello', undefined, limit)).status());
    expect(statuses).toEqual([200, 200, 200, 429, 429]);
    const blocked = await chatApi.chat('Hello', undefined, limit);
    expect(blocked.headers()['retry-after']).toBe('60');
  });

  test('SEC-012 rate limiting is per user: a fresh token is not blocked', async ({ chatApi }) => {
    const limit = { headers: { 'x-test-rate-limit': '1' } };
    await chatApi.chat('Hello', undefined, limit);
    expect((await chatApi.chat('Hello', undefined, limit)).status()).toBe(429);
    const fresh = await chatApi.login();
    expect((await chatApi.chat('Hello', undefined, { auth: fresh, ...limit })).status()).toBe(200);
  });
});
