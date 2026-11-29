// Generates the README screenshots: `npm run screenshots` (needs `npx playwright install chromium`).
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';

const PORT = 3400, base = `http://localhost:${PORT}`;
const server = spawn('node', ['chatbot-app/server.js'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(`${base}/api/health`)).ok) break; } catch { /* waiting */ } await new Promise((r) => setTimeout(r, 250)); }
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  await ctx.addInitScript(() => localStorage.setItem('cc-theme', 'dark'));
  const page = await ctx.newPage();

  await page.goto(`${base}/`);
  for (const q of ['Hello', 'How do I get a refund?']) {
    await page.getByRole('textbox', { name: 'Message' }).fill(q);
    await page.getByRole('button', { name: 'Send' }).click();
  }
  await page.getByTestId('bot-message').nth(1).waitFor();
  await page.screenshot({ path: 'docs/screenshots/chatbot.png' });

  for (const route of ['overview', 'suites', 'api', 'quality', 'security', 'analytics', 'reports']) {
    await page.goto(`${base}/dashboard/#/${route}`);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `docs/screenshots/${route}.png`, fullPage: route !== 'overview' });
  }
  await browser.close();
  console.log('Screenshots written to docs/screenshots/');
} finally { server.kill(); }
