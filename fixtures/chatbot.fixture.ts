import { test as base } from '@playwright/test';
import { ChatPage } from '../pages/ChatPage';
import { ChatApi } from '../utils/api-client';
import { ResponseValidator } from '../utils/response-validator';
export { expect } from '../utils/custom-matchers';

/** Options settable from playwright.config.ts (`use: { minScore: 0.8 }`). */
export type ChatCheckOptions = { minScore: number };

type TestFixtures = {
  chatPage: ChatPage; // opened chatbot UI
  chatApi: ChatApi; // authenticated API client
  validator: ResponseValidator;
};

export const test = base.extend<TestFixtures & ChatCheckOptions>({
  minScore: [1, { option: true }],

  // Fixture = setup + teardown in one place. Code after `use()` is the teardown.
  chatPage: async ({ page }, use, testInfo) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    const chat = new ChatPage(page);
    await chat.open();
    await use(chat);
    if (pageErrors.length) {
      await testInfo.attach('page-errors', { body: pageErrors.join('\n'), contentType: 'text/plain' });
    }
  },

  chatApi: async ({ request }, use, testInfo) => {
    const api = new ChatApi(request);
    await api.login();
    await use(api);
    if (api.timings.length) {
      await testInfo.attach('api-timing', { body: JSON.stringify(api.timings), contentType: 'application/json' });
    }
  },

  validator: async ({}, use) => use(new ResponseValidator()),
});
