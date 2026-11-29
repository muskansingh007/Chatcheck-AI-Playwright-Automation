import { test, expect } from '@playwright/test';

const PAGES = [
  ['overview', 'Overview'], ['playground', 'Chatbot Playground'], ['suites', 'Test Suites'], ['execution', 'Test Execution'],
  ['api', 'API Testing'], ['quality', 'Response Quality'], ['security', 'Security Center'], ['analytics', 'Test Analytics'],
  ['reports', 'Reports'], ['settings', 'Settings'],
];

test.describe('Dashboard platform', { tag: ['@ui', '@platform'] }, () => {
  for (const [id, title] of PAGES) {
    test(`PLAT-001 ${title} page opens without errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`/dashboard/#/${id}`);
      await expect(page.locator('#page-title')).toHaveText(title);
      await expect(page.locator('#view')).not.toBeEmpty();
      expect(errors).toEqual([]);
    });
  }

  test('PLAT-002 sidebar links navigate between pages', async ({ page, isMobile }) => {
    await page.goto('/dashboard/');
    if (isMobile) await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('link', { name: 'Test Suites' }).click();
    await expect(page).toHaveURL(/#\/suites$/);
    await expect(page.locator('#page-title')).toHaveText('Test Suites');
  });

  test('PLAT-003 theme choice persists across a reload', async ({ page }) => {
    await page.goto('/dashboard/');
    await page.getByRole('button', { name: 'Dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('PLAT-004 API Testing page sends a real request to the backend', async ({ page }) => {
    await page.goto('/dashboard/#/api');
    await page.getByRole('button', { name: 'Send request' }).click();
    await expect(page.locator('#resp .badge').first()).toContainText('200');
    await expect(page.locator('#resp')).toContainText('"status": "ok"');
  });

  test('PLAT-005 Test Execution builds the matching Playwright command', async ({ page }) => {
    await page.goto('/dashboard/#/execution');
    await page.locator('#scope').selectOption('security');
    await page.locator('#proj').selectOption('chromium');
    await expect(page.locator('#cmd code')).toHaveText('npx playwright test --grep @security --project=chromium');
  });

  test('PLAT-006 embedded playground talks to the real chatbot', async ({ page }) => {
    await page.goto('/dashboard/#/playground');
    const chat = page.frameLocator('iframe[title="Chatbot playground"]');
    await chat.getByRole('textbox', { name: 'Message' }).fill('Hello');
    await chat.getByRole('button', { name: 'Send' }).click();
    await expect(chat.getByTestId('bot-message')).toHaveCount(1);
  });
});
