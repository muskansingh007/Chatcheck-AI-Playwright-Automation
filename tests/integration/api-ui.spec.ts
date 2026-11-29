import { test, expect } from '../../fixtures/chatbot.fixture';
import { ChatPage } from '../../pages/ChatPage';

test.describe('API and UI integration', { tag: '@integration' }, () => {
  test('INT-001 a conversation created through the API appears in the UI', async ({ page, context, chatApi }) => {
    const sessionId = `int-${Date.now()}`;
    await chatApi.chat('What are your support hours?', sessionId);

    // Seed the browser with the API user's identity, like a restored login session.
    await context.addInitScript(([token, id]) => {
      localStorage.setItem('token', token);
      localStorage.setItem('sessionId', id);
    }, [chatApi.token, sessionId]);

    const chat = new ChatPage(page);
    await chat.open();
    await expect(chat.userMessages).toHaveText(['What are your support hours?']);
    await expect(chat.botMessages.first()).toContainText('9 AM');
  });

  test('INT-002 a message sent in the UI is stored by the API', async ({ chatPage, page, chatApi }) => {
    await chatPage.ask('How do I get a refund?');
    const { token, sessionId } = await page.evaluate(() => ({
      token: localStorage.getItem('token') ?? '',
      sessionId: localStorage.getItem('sessionId') ?? '',
    }));
    chatApi.token = token; // act as the same user as the browser
    // expect.poll retries until the backend state matches.
    await expect
      .poll(async () => (await (await chatApi.get(`/api/sessions/${sessionId}/history`)).json()).messages.length)
      .toBe(2);
  });

  test('INT-003 the UI sends the expected request payload and auth header', async ({ chatPage, page }) => {
    const requestPromise = page.waitForRequest((r) => r.url().endsWith('/api/chat') && r.method() === 'POST');
    await chatPage.send('Hello');
    const request = await requestPromise;
    expect(request.postDataJSON()).toMatchObject({ message: 'Hello' });
    expect(request.headers()['authorization']).toMatch(/^Bearer tok_/);
    const response = await request.response();
    expect(response?.status()).toBe(200);
  });

  test('INT-004 clearing in the UI empties the history on the server', async ({ chatPage, page, chatApi }) => {
    await chatPage.ask('Hello');
    await chatPage.clear();
    const { token, sessionId } = await page.evaluate(() => ({
      token: localStorage.getItem('token') ?? '',
      sessionId: localStorage.getItem('sessionId') ?? '',
    }));
    chatApi.token = token;
    await expect(async () => {
      const body = await (await chatApi.get(`/api/sessions/${sessionId}/history`)).json();
      expect(body.messages).toHaveLength(0);
    }).toPass({ timeout: 5000 }); // toPass retries a whole block of assertions
  });
});
