# Interview guide

## 30-second pitch
"ChatCheck is a Playwright and TypeScript framework for testing AI chatbots. Because LLM replies are non-deterministic, I
score responses against rules (keywords, relevance, length, safety) instead of comparing strings. It covers UI, API,
negative and security testing, runs across three browsers in GitHub Actions, and feeds a custom dashboard."

## Questions you should be ready for
| Question | Answer pointers |
|---|---|
| How do you test non-deterministic output? | `ResponseValidator` scoring, `MIN_SCORE`, consistency check, `--repeat-each` for flakiness |
| How do you keep tests from being flaky? | Web-first assertions and auto-waiting, no fixed sleeps, isolated contexts per test, per-request test headers instead of shared server state |
| How do you test failure paths? | `page.route` abort/fulfill, offline mode, timeouts, malformed bodies (`NEG-006…010`) |
| What security testing did you do and how do you know the detector works? | Injection, leakage, XSS, isolation, rate limit; `SEC-002` proves the detector flags a deliberately vulnerable bot; `SEC-003` uses `test.fail` for a tracked defect |
| Why fixtures over `beforeEach`? | Composable, typed, lazy, with built-in teardown; only the tests that need `chatPage` pay for a browser |
| How does CI work? | Typecheck, then a project matrix, retries and flaky-fail gate in CI, reports as artifacts |
| How would you adapt it to a real LLM? | Swap locators/API client, relax rules, set `MIN_SCORE`, measure variability with `--repeat-each` |
| What would you add next? | axe accessibility, visual regression, HAR replay, streaming/WebSocket tests |

## Demo script (5 minutes)
1. `npm start` and show the bot, then `npm run test:ui-mode` and run `UI-013`.
2. Show `ChatPage.ts` and one test to explain POM and fixtures.
3. Open `QUAL-001` evaluation attachment in the HTML report.
4. Run `SEC-002`/`SEC-003` to show the leak detector catching `x-bug-mode: leak`.
5. Open `/dashboard`.
