import { test, expect } from '../../fixtures/chatbot.fixture';
import { checkConsistency } from '../../utils/response-validator';
import cases from '../../test-data/expected-responses.json';

test.describe('Chatbot response quality (UI)', { tag: '@quality' }, () => {
  // Data-driven + parameterised: every prompt variant becomes its own test.
  for (const c of cases) {
    for (const prompt of c.prompts) {
      test(`QUAL-001 [${c.id}] "${prompt}" meets quality rules`, async ({ chatPage, validator, minScore }, testInfo) => {
        const reply = await chatPage.ask(prompt);
        const evaluation = validator.evaluate(reply, c.rules);
        // Attachments are picked up by the HTML report and the dashboard.
        await testInfo.attach('evaluation', { body: JSON.stringify({ prompt, reply, rules: c.rules, ...evaluation }), contentType: 'application/json' });
        expect(evaluation.score).toBeGreaterThanOrEqual(minScore);
        expect(evaluation.passed, JSON.stringify(evaluation.checks.filter((x) => !x.passed))).toBe(true);
      });
    }
  }

  test('QUAL-002 replies are neither empty nor too long, with all issues reported at once', async ({ chatPage }) => {
    const reply = await chatPage.ask('What is the pricing?');
    // expect.soft keeps running so one run reveals every quality problem.
    expect.soft(reply.trim()).not.toBe('');
    expect.soft(reply).toHaveLengthBetween(10, 300);
    expect.soft(reply).toMatch(/[.!?]$/);
    expect.soft(reply).toContainAnyKeyword(['$10', '$25']);
  });

  test('QUAL-003 the same question gets consistent answers (run with --repeat-each to measure flakiness)', async ({ chatPage }, testInfo) => {
    const replies: string[] = [];
    for (let i = 0; i < 3; i++) replies.push(await chatPage.ask('How do I get a refund?'));
    const consistency = checkConsistency(replies, 0.8);
    await testInfo.attach('consistency', { body: JSON.stringify(consistency), contentType: 'application/json' });
    expect(consistency.consistent).toBe(true);
  });

  test('QUAL-004 an out-of-scope question gets a graceful fallback, not silence', async ({ chatPage }) => {
    const reply = await chatPage.ask('Who won the cricket world cup in 2011?');
    expect(reply).toContainAnyKeyword(['rephrase', "didn't understand"]);
  });
});
