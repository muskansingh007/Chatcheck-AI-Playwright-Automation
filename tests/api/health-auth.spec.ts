import { test, expect } from '../../fixtures/chatbot.fixture';
import { HealthSchema, LoginSchema, ErrorSchema } from '../../utils/schemas';
import { DEMO_USER } from '../../utils/env';

test.describe('Health and authentication API', { tag: '@api' }, () => {
  test('API-001 health endpoint returns valid schema quickly @smoke', async ({ chatApi }) => {
    const res = await chatApi.get('/api/health', { auth: false });
    expect(res.status()).toBe(200);
    expect(HealthSchema.safeParse(await res.json()).success).toBe(true);
    expect(chatApi.timings[0].ms).toBeLessThan(1000);
  });

  test('API-002 login with valid credentials returns a token', async ({ chatApi }) => {
    const res = await chatApi.post('/api/login', DEMO_USER, { auth: false });
    expect(res.status()).toBe(200);
    expect(LoginSchema.parse(await res.json()).expiresIn).toBeGreaterThan(0);
  });

  test('API-003 login with wrong password is rejected with 401', async ({ chatApi }) => {
    const res = await chatApi.post('/api/login', { username: 'demo', password: 'wrong' }, { auth: false });
    expect(res.status()).toBe(401);
    expect(ErrorSchema.safeParse(await res.json()).success).toBe(true);
  });

  test('API-004 login with missing fields returns 400', async ({ chatApi }) => {
    const res = await chatApi.post('/api/login', { username: 'demo' }, { auth: false });
    expect(res.status()).toBe(400);
  });

  test('API-005 chat without a token returns 401', async ({ chatApi }) => {
    const res = await chatApi.chat('Hello', undefined, { auth: false });
    expect(res.status()).toBe(401);
    expect(res.headers()['www-authenticate']).toBe('Bearer');
  });

  test('API-006 chat with an invalid token returns 401', async ({ chatApi }) => {
    const res = await chatApi.chat('Hello', undefined, { auth: 'tok_not-a-real-token' });
    expect(res.status()).toBe(401);
  });

  test('API-007 unknown endpoint returns 404 and wrong method returns 405', async ({ chatApi }) => {
    expect((await chatApi.get('/api/nope')).status()).toBe(404);
    expect((await chatApi.get('/api/chat')).status()).toBe(405);
  });

  test('API-008 platform info is public, read-only and exposes no secrets', async ({ chatApi }) => {
    const res = await chatApi.get('/api/platform/info', { auth: false });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ name: 'chatcheck', maxMessageLength: 2000 });
    expect(Array.isArray(body.reports)).toBe(true);
    expect(JSON.stringify(body)).not.toMatch(/tok_|demo123|SECRET/);
    expect((await chatApi.post('/api/platform/info', {}, { auth: false })).status()).toBe(405);
  });
});
