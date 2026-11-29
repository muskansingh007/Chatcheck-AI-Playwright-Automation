import { test, expect } from '../../fixtures/chatbot.fixture';
import { ChatPage } from '../../pages/ChatPage';

test.describe('Chatbot UI: core flows', { tag: '@ui' }, () => {
  // Hook: on failure, attach the visible conversation so the report shows what the user saw.
  test.afterEach(async ({ chatPage }, testInfo) => {
    if (testInfo.status !== testInfo.expectedStatus) {
      await testInfo.attach('transcript', { body: await chatPage.conversation.innerText(), contentType: 'text/plain' });
    }
  });

  test('UI-001 opens with an empty conversation and a ready input @smoke', async ({ chatPage }) => {
    await expect(chatPage.page).toHaveTitle('ChatCheck Bot');
    await expect(chatPage.emptyState).toBeVisible();
    await expect(chatPage.botMessages).toHaveCount(0);
    await expect(chatPage.input).toBeEditable();
  });

  test('UI-002 sends a message and shows the bot reply @smoke', async ({ chatPage }) => {
    const reply = await chatPage.ask('Hello');
    await expect(chatPage.userMessages.first()).toHaveText('Hello');
    await expect(chatPage.botMessages.first()).toBeVisible();
    expect(reply).toContainAnyKeyword(['hello', 'help']);
    await expect(chatPage.emptyState).toBeHidden();
  });

  test('UI-003 input is cleared after sending', async ({ chatPage }) => {
    await chatPage.ask('Hello');
    await expect(chatPage.input).toHaveValue('');
  });

  test('UI-004 empty message shows validation and sends nothing', async ({ chatPage }) => {
    await chatPage.send('');
    await expect(chatPage.error).toHaveText('Please enter a message.');
    await expect(chatPage.userMessages).toHaveCount(0);
  });

  test('UI-005 whitespace-only message is rejected', async ({ chatPage }) => {
    await chatPage.send('     ');
    await expect(chatPage.error).toBeVisible();
    await expect(chatPage.userMessages).toHaveCount(0);
  });

  test('UI-006 validation message disappears on the next valid send', async ({ chatPage }) => {
    await chatPage.send('');
    await expect(chatPage.error).toBeVisible();
    await chatPage.ask('Hello');
    await expect(chatPage.error).toBeHidden();
  });

  test('UI-007 pressing Enter submits the message', async ({ chatPage }) => {
    await chatPage.input.fill('What are your support hours?');
    await chatPage.input.press('Enter');
    await expect(chatPage.botMessages).toHaveCount(1);
  });

  test('UI-008 keyboard: Tab moves focus from input to Send', async ({ chatPage }) => {
    await chatPage.input.focus();
    await chatPage.page.keyboard.press('Tab');
    await expect(chatPage.sendButton).toBeFocused();
  });

  test('UI-009 conversation keeps user/bot order across consecutive messages', async ({ chatPage }) => {
    await test.step('send three questions', async () => {
      await chatPage.ask('Hello');
      await chatPage.ask('How do I get a refund?');
      await chatPage.ask('What is the pricing?');
    });
    await test.step('verify alternating order', async () => {
      const roles = await chatPage.conversation.locator('li').evaluateAll((li) => li.map((e) => (e as HTMLElement).dataset.role));
      expect(roles).toEqual(['user', 'bot', 'user', 'bot', 'user', 'bot']);
    });
    await expect(chatPage.botMessages.nth(1)).toContainText('Refunds');
  });

  test('UI-010 typing indicator shows while waiting for a slow reply', async ({ chatPage, page }) => {
    await page.route('**/api/chat', (route) =>
      route.continue({ headers: { ...route.request().headers(), 'x-test-delay': '1000' } }),
    );
    await chatPage.send('Hello');
    await expect(chatPage.typingIndicator).toBeVisible();
    await expect(chatPage.botMessages).toHaveCount(1);
    await expect(chatPage.typingIndicator).toBeHidden();
  });

  test('UI-011 clear chat (confirm) removes the conversation', async ({ chatPage }) => {
    await chatPage.ask('Hello');
    await chatPage.clear(true);
    await expect(chatPage.userMessages).toHaveCount(0);
    await expect(chatPage.botMessages).toHaveCount(0);
    await expect(chatPage.emptyState).toBeVisible();
  });

  test('UI-012 clear chat (cancel) keeps the conversation and shows the right prompt', async ({ chatPage, page }) => {
    await chatPage.ask('Hello');
    let message = '';
    page.once('dialog', (d) => { message = d.message(); void d.dismiss(); });
    await chatPage.clearButton.click();
    expect(message).toContain('Clear the whole conversation');
    await expect(chatPage.botMessages).toHaveCount(1);
  });

  test('UI-013 conversation persists after a page reload @smoke', async ({ chatPage, page }) => {
    await chatPage.ask('What are your support hours?');
    await page.reload();
    await expect(chatPage.userMessages).toHaveCount(1);
    await expect(chatPage.botMessages.first()).toContainText('9 AM');
  });

  test('UI-014 a cleared conversation stays cleared after reload', async ({ chatPage, page }) => {
    await chatPage.ask('Hello');
    await chatPage.clear();
    await page.reload();
    await expect(chatPage.emptyState).toBeVisible();
  });

  test('UI-015 two browser contexts have isolated conversations', async ({ chatPage, browser }) => {
    await chatPage.ask('Hello');
    const otherContext = await browser.newContext(); // fresh cookies + localStorage = another user
    const other = new ChatPage(await otherContext.newPage());
    await other.open();
    await expect(other.emptyState).toBeVisible();
    await expect(other.userMessages).toHaveCount(0);
    await otherContext.close();
  });

  test('UI-016 dark mode toggle updates theme and pressed state', async ({ chatPage, page }) => {
    await chatPage.themeButton.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(chatPage.themeButton).toHaveAttribute('aria-pressed', 'true');
    await chatPage.themeButton.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('UI-017 copy button puts the bot reply on the clipboard', async ({ chatPage, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Clipboard permissions are only grantable in Chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const reply = await chatPage.ask('How can I contact support?');
    await chatPage.botMessages.first().getByRole('button', { name: 'Copy response' }).click();
    await expect.poll(() => chatPage.page.evaluate(() => navigator.clipboard.readText())).toBe(reply);
  });

  test('UI-018 form exposes an accessible structure (ARIA snapshot)', async ({ chatPage }) => {
    await expect(chatPage.page.locator('#chat-form')).toMatchAriaSnapshot(`
      - textbox "Message"
      - button "Send"
    `);
  });

  test('UI-019 widget works when embedded in an iframe', async ({ page }) => {
    await page.goto('/embed.html');
    const widget = page.frameLocator('iframe[title="ChatCheck widget"]');
    await widget.getByRole('textbox', { name: 'Message' }).fill('Hello');
    await widget.getByRole('button', { name: 'Send' }).click();
    await expect(widget.getByTestId('bot-message')).toHaveCount(1);
  });
});
