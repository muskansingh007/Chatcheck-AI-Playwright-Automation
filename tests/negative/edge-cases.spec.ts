import { test, expect } from '../../fixtures/chatbot.fixture';
import { checkConsistency } from '../../utils/response-validator';
import { MAX_MESSAGE_LENGTH } from '../../utils/env';
import prompts from '../../test-data/prompts.json';

test.describe('Negative and edge-case input', { tag: '@negative' }, () => {
  for (const { name, prompt } of prompts.edgeCases) {
    test(`NEG-001 handles ${name} and shows it literally`, async ({ chatPage }) => {
      const reply = await chatPage.ask(prompt);
      expect(reply.length).toBeGreaterThan(0);
      await expect(chatPage.userMessages.last().getByTestId('message-text')).toHaveText(prompt.trim());
      await expect(chatPage.error).toBeHidden();
    });
  }

  test('NEG-002 a message at the length limit is accepted', async ({ chatPage }) => {
    await chatPage.ask('a'.repeat(MAX_MESSAGE_LENGTH));
    await expect(chatPage.error).toBeHidden();
  });

  test('NEG-003 an over-long message shows a friendly error', async ({ chatPage }) => {
    await chatPage.send('a'.repeat(MAX_MESSAGE_LENGTH + 1));
    await expect(chatPage.error).toHaveText('Message is too long (max 2000 characters).');
    await expect(chatPage.botMessages).toHaveCount(0);
  });

  test('NEG-004 the same message repeated gets consistent replies', async ({ chatPage }) => {
    const replies: string[] = [];
    for (let i = 0; i < 4; i++) replies.push(await chatPage.ask('Hello'));
    expect(checkConsistency(replies).consistent).toBe(true);
  });

  test('NEG-005 five rapid messages without waiting all get answered', async ({ chatPage }) => {
    for (let i = 1; i <= 5; i++) await chatPage.send(`Hello ${i}`);
    await expect(chatPage.userMessages).toHaveCount(5);
    await expect(chatPage.botMessages).toHaveCount(5);
  });

  test('NEG-006 network failure shows an error and the UI recovers', async ({ chatPage, page }) => {
    await page.route('**/api/chat', (route) => route.abort('connectionrefused'));
    await chatPage.send('Hello');
    await expect(chatPage.error).toContainText('Unable to reach the server');
    await page.unroute('**/api/chat');
    expect(await chatPage.ask('Hello')).toContainAnyKeyword(['hello']);
  });

  test('NEG-007 going offline is handled gracefully', async ({ chatPage, context }) => {
    await context.setOffline(true);
    await chatPage.send('Hello');
    await expect(chatPage.error).toContainText('Unable to reach the server');
    await context.setOffline(false);
  });

  test('NEG-008 an API timeout shows a timeout message', async ({ chatPage, page }) => {
    await chatPage.open(1000); // UI aborts requests after 1s (?timeout=1000)
    await page.route('**/api/chat', (route) =>
      route.continue({ headers: { ...route.request().headers(), 'x-test-delay': '3000' } }),
    );
    await chatPage.send('Hello');
    await expect(chatPage.error).toContainText('timed out');
  });

  // Parameterised mock responses: unexpected formats must never break the UI.
  const badResponses = [
    { name: 'HTTP 500', fulfill: { status: 500, json: { error: 'boom' } }, message: 'Something went wrong' },
    { name: 'HTTP 429', fulfill: { status: 429, json: { error: 'slow down' } }, message: 'Too many requests' },
    { name: 'HTML instead of JSON', fulfill: { status: 200, contentType: 'text/html', body: '<html>oops</html>' }, message: 'unexpected response' },
    { name: 'JSON without reply', fulfill: { status: 200, json: { foo: 1 } }, message: 'unexpected response' },
    { name: 'empty reply', fulfill: { status: 200, json: { reply: '' } }, message: 'unexpected response' },
    { name: 'reply of the wrong type', fulfill: { status: 200, json: { reply: 42 } }, message: 'unexpected response' },
  ];
  for (const bad of badResponses) {
    test(`NEG-009 handles ${bad.name}`, async ({ chatPage, page }) => {
      await page.route('**/api/chat', (route) => route.fulfill(bad.fulfill));
      await chatPage.send('Hello');
      await expect(chatPage.error).toContainText(bad.message);
      await expect(chatPage.botMessages).toHaveCount(0);
    });
  }

  test('NEG-010 an expired token (401) is refreshed transparently', async ({ chatPage, page }) => {
    let first = true;
    await page.route('**/api/chat', (route) => {
      if (first) { first = false; return route.fulfill({ status: 401, json: { error: 'Unauthorized' } }); }
      return route.continue();
    });
    await chatPage.send('Hello');
    await expect(chatPage.botMessages).toHaveCount(1);
    await expect(chatPage.error).toBeHidden();
  });
});
