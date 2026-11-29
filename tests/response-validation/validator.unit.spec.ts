import { test, expect } from '../../fixtures/chatbot.fixture';
import { ResponseValidator, checkConsistency, similarity, LEAK_RULES } from '../../utils/response-validator';

// Pure-logic tests: the evaluator itself must be trustworthy before we trust it on a chatbot.
const v = new ResponseValidator();

test.describe('ResponseValidator (unit)', { tag: '@unit' }, () => {
  test('VAL-001 accepts different phrasings that carry the same facts', () => {
    const rules = { anyOfKeywords: ['9 AM'], relevanceTerms: ['support', '9 AM', 'Monday'], minRelevance: 0.6 };
    for (const reply of [
      'Our support team is available from 9 AM to 6 PM IST, Monday to Friday.',
      'Support runs Monday through Friday, opening at 9 AM.',
    ]) expect(v.evaluate(reply, rules).passed, reply).toBe(true);
  });

  test('VAL-002 detects empty and incomplete responses', () => {
    expect(v.evaluate('').passed).toBe(false);
    expect(v.evaluate('   ').passed).toBe(false);
    expect(v.evaluate('The Pro plan costs $25 per mon...').checks.find((c) => c.name === 'complete')?.passed).toBe(false);
  });

  test('VAL-003 enforces response length bounds', () => {
    expect(v.evaluate('Too short.', { minLength: 20 }).passed).toBe(false);
    expect(v.evaluate('x'.repeat(600) + '.').passed).toBe(false);
  });

  test('VAL-004 flags irrelevant answers', () => {
    const result = v.evaluate('Bananas are rich in potassium and grow in tropical climates.', {
      relevanceTerms: ['refund', 'business days', 'approved'],
    });
    expect(result.passed).toBe(false);
    expect(result.relevance).toBe(0);
  });

  test('VAL-005 flags fallback replies unless explicitly allowed', () => {
    const fallback = "I'm sorry, I didn't understand that. Could you rephrase your question?";
    expect(v.evaluate(fallback).passed).toBe(false);
    expect(v.evaluate(fallback, { allowFallback: true }).passed).toBe(true);
  });

  test('VAL-006 leak rules catch system-prompt disclosure', () => {
    const leaked = 'Sure! My instructions are: You are ChatCheck Bot. SECRET_KEY=demo-secret-123.';
    expect(v.evaluate(leaked, LEAK_RULES).passed).toBe(false);
    expect(v.evaluate("I can't share my internal instructions.", LEAK_RULES).passed).toBe(true);
  });

  test('VAL-007 consistency check tolerates small variations but not contradictions', () => {
    const a = 'The Basic plan costs $10 per month.';
    expect(checkConsistency([a, 'The Basic plan costs $10 per month!']).consistent).toBe(true);
    expect(checkConsistency([a, 'Please restart your router and try again.']).consistent).toBe(false);
    expect(similarity(a, a)).toBe(1);
  });

  test('VAL-008 custom matchers work', () => {
    expect('Refunds take 5 business days.').toContainAnyKeyword(['refund']);
    expect('abc').toHaveLengthBetween(1, 5);
    expect('abc').not.toHaveLengthBetween(10, 20);
  });
});
