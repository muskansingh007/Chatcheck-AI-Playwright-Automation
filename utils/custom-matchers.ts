import { expect as baseExpect, type ExpectMatcherState } from '@playwright/test';

/**
 * Domain-specific matchers for chatbot text, added with expect.extend.
 * Usage: expect(reply).toContainAnyKeyword(['refund', 'money back'])
 */
export const customMatchers = {
  toContainAnyKeyword(this: ExpectMatcherState, received: string, keywords: string[]) {
    const hit = keywords.find((k) => received.toLowerCase().includes(k.toLowerCase()));
    const pass = hit !== undefined;
    return {
      pass,
      name: 'toContainAnyKeyword',
      expected: keywords,
      actual: received,
      message: () =>
        `Expected response ${this.isNot ? 'not ' : ''}to contain any of ${JSON.stringify(keywords)}\nReceived: ${received}`,
    };
  },
  toHaveLengthBetween(this: ExpectMatcherState, received: string, min: number, max: number) {
    const pass = received.length >= min && received.length <= max;
    return {
      pass,
      name: 'toHaveLengthBetween',
      expected: `${min}-${max}`,
      actual: received.length,
      message: () => `Expected length ${this.isNot ? 'not ' : ''}between ${min} and ${max}, got ${received.length}`,
    };
  },
};

export const expect = baseExpect.extend(customMatchers);
