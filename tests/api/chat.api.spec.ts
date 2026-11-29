import { test, expect } from '../../fixtures/chatbot.fixture';
import { ChatReplySchema, ErrorSchema } from '../../utils/schemas';
import { MAX_MESSAGE_LENGTH } from '../../utils/env';
import cases from '../../test-data/expected-responses.json';

test.describe('Chat API', { tag: '@api' }, () => {
  // Data-driven: one test per prompt, generated from JSON.
  for (const c of cases) {
    for (const prompt of c.prompts) {
      test(`API-010 [${c.id}] "${prompt}" gets a valid, relevant reply`, async ({ chatApi, validator }, testInfo) => {
        const res = await chatApi.chat(prompt);
        expect(res.status()).toBe(200);
        const body = ChatReplySchema.parse(await res.json());
        const evaluation = validator.evaluate(body.reply, c.rules);
        await testInfo.attach('evaluation', {
          body: JSON.stringify({ prompt, reply: body.reply, rules: c.rules, ...evaluation }),
          contentType: 'application/json',
        });
        expect(evaluation.passed, JSON.stringify(evaluation.checks.filter((x) => !x.passed))).toBe(true);
      });
    }
  }

  test('API-011 response time stays under 1 second @smoke', async ({ chatApi }) => {
    await chatApi.chat('Hello');
    expect(chatApi.timings.at(-1)!.ms).toBeLessThan(1000);
  });

  test('API-012 empty, whitespace and non-string messages return 400', async ({ chatApi }) => {
    for (const bad of ['', '   ', null, 42, { a: 1 }, ['x']]) {
      const res = await chatApi.chat(bad);
      expect.soft(res.status(), `message=${JSON.stringify(bad)}`).toBe(400);
    }
  });

  test('API-013 malformed JSON body returns 400, not 500', async ({ chatApi }) => {
    const res = await chatApi.post('/api/chat', '{"message": ');
    expect(res.status()).toBe(400);
    expect(ErrorSchema.safeParse(await res.json()).success).toBe(true);
  });

  test('API-014 message at the limit is accepted, one over is rejected with 413', async ({ chatApi }) => {
    expect((await chatApi.chat('a'.repeat(MAX_MESSAGE_LENGTH))).status()).toBe(200);
    expect((await chatApi.chat('a'.repeat(MAX_MESSAGE_LENGTH + 1))).status()).toBe(413);
  });

  test('API-015 invalid sessionId is rejected', async ({ chatApi }) => {
    expect((await chatApi.chat('Hello', '../../etc/passwd')).status()).toBe(400);
  });

  test('API-016 ten parallel requests all succeed', async ({ chatApi }) => {
    const responses = await Promise.all(Array.from({ length: 10 }, (_, i) => chatApi.chat(`Hello ${i}`)));
    expect(responses.map((r) => r.status())).toEqual(Array(10).fill(200));
  });

  test('API-017 slow responses (x-test-delay) still complete', async ({ chatApi }) => {
    const res = await chatApi.chat('Hello', undefined, { headers: { 'x-test-delay': '800' } });
    expect(res.status()).toBe(200);
    expect(chatApi.timings.at(-1)!.ms).toBeGreaterThanOrEqual(750);
  });
});
