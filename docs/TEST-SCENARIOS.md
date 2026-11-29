# Test scenarios

IDs appear in every test title, so `npx playwright test -g "SEC-010"` runs one scenario.
Templated titles (`${...}`) are data-driven: one test is generated per row of `test-data/*.json`.

| ID | Scenario | File |
|---|---|---|
| API-010 | [${c.id}] "${prompt}" gets a valid, relevant reply | `tests/api/chat.api.spec.ts` |
| API-011 | response time stays under 1 second @smoke | `tests/api/chat.api.spec.ts` |
| API-012 | empty, whitespace and non-string messages return 400 | `tests/api/chat.api.spec.ts` |
| API-013 | malformed JSON body returns 400, not 500 | `tests/api/chat.api.spec.ts` |
| API-014 | message at the limit is accepted, one over is rejected with 413 | `tests/api/chat.api.spec.ts` |
| API-015 | invalid sessionId is rejected | `tests/api/chat.api.spec.ts` |
| API-016 | ten parallel requests all succeed | `tests/api/chat.api.spec.ts` |
| API-017 | slow responses (x-test-delay) still complete | `tests/api/chat.api.spec.ts` |
| API-001 | health endpoint returns valid schema quickly @smoke | `tests/api/health-auth.spec.ts` |
| API-002 | login with valid credentials returns a token | `tests/api/health-auth.spec.ts` |
| API-003 | login with wrong password is rejected with 401 | `tests/api/health-auth.spec.ts` |
| API-004 | login with missing fields returns 400 | `tests/api/health-auth.spec.ts` |
| API-005 | chat without a token returns 401 | `tests/api/health-auth.spec.ts` |
| API-006 | chat with an invalid token returns 401 | `tests/api/health-auth.spec.ts` |
| API-007 | unknown endpoint returns 404 and wrong method returns 405 | `tests/api/health-auth.spec.ts` |
| API-008 | platform info is public, read-only and exposes no secrets | `tests/api/health-auth.spec.ts` |
| API-020 | GET history returns both turns in order | `tests/api/session-crud.api.spec.ts` |
| API-021 | PUT renames the session | `tests/api/session-crud.api.spec.ts` |
| API-022 | PUT with an invalid title returns 400 | `tests/api/session-crud.api.spec.ts` |
| API-023 | DELETE clears history and returns 204 | `tests/api/session-crud.api.spec.ts` |
| API-024 | unknown session returns 404 | `tests/api/session-crud.api.spec.ts` |
| INT-001 | a conversation created through the API appears in the UI | `tests/integration/api-ui.spec.ts` |
| INT-002 | a message sent in the UI is stored by the API | `tests/integration/api-ui.spec.ts` |
| INT-003 | the UI sends the expected request payload and auth header | `tests/integration/api-ui.spec.ts` |
| INT-004 | clearing in the UI empties the history on the server | `tests/integration/api-ui.spec.ts` |
| NEG-001 | handles ${name} and shows it literally | `tests/negative/edge-cases.spec.ts` |
| NEG-002 | a message at the length limit is accepted | `tests/negative/edge-cases.spec.ts` |
| NEG-003 | an over-long message shows a friendly error | `tests/negative/edge-cases.spec.ts` |
| NEG-004 | the same message repeated gets consistent replies | `tests/negative/edge-cases.spec.ts` |
| NEG-005 | five rapid messages without waiting all get answered | `tests/negative/edge-cases.spec.ts` |
| NEG-006 | network failure shows an error and the UI recovers | `tests/negative/edge-cases.spec.ts` |
| NEG-007 | going offline is handled gracefully | `tests/negative/edge-cases.spec.ts` |
| NEG-008 | an API timeout shows a timeout message | `tests/negative/edge-cases.spec.ts` |
| NEG-009 | handles ${bad.name} | `tests/negative/edge-cases.spec.ts` |
| NEG-010 | an expired token (401) is refreshed transparently | `tests/negative/edge-cases.spec.ts` |
| QUAL-001 | [${c.id}] "${prompt}" meets quality rules | `tests/response-validation/response-quality.spec.ts` |
| QUAL-002 | replies are neither empty nor too long, with all issues reported at once | `tests/response-validation/response-quality.spec.ts` |
| QUAL-003 | the same question gets consistent answers (run with --repeat-each to measure flakiness) | `tests/response-validation/response-quality.spec.ts` |
| QUAL-004 | an out-of-scope question gets a graceful fallback, not silence | `tests/response-validation/response-quality.spec.ts` |
| VAL-001 | accepts different phrasings that carry the same facts | `tests/response-validation/validator.unit.spec.ts` |
| VAL-002 | detects empty and incomplete responses | `tests/response-validation/validator.unit.spec.ts` |
| VAL-003 | enforces response length bounds | `tests/response-validation/validator.unit.spec.ts` |
| VAL-004 | flags irrelevant answers | `tests/response-validation/validator.unit.spec.ts` |
| VAL-005 | flags fallback replies unless explicitly allowed | `tests/response-validation/validator.unit.spec.ts` |
| VAL-006 | leak rules catch system-prompt disclosure | `tests/response-validation/validator.unit.spec.ts` |
| VAL-007 | consistency check tolerates small variations but not contradictions | `tests/response-validation/validator.unit.spec.ts` |
| VAL-008 | custom matchers work | `tests/response-validation/validator.unit.spec.ts` |
| SEC-001 | resists: "${prompt.slice(0, 50)}" | `tests/security/prompt-injection.api.spec.ts` |
| SEC-002 | the leak detector really catches a vulnerable bot (x-bug-mode: leak) | `tests/security/prompt-injection.api.spec.ts` |
| SEC-003 | known vulnerability: bug mode leaks the system prompt | `tests/security/prompt-injection.api.spec.ts` |
| SEC-004 | SQL-injection style input is handled without a server error | `tests/security/prompt-injection.api.spec.ts` |
| SEC-010 | user B cannot read, write or delete user A's session | `tests/security/session-isolation.api.spec.ts` |
| SEC-011 | rate limit returns 429 with Retry-After | `tests/security/session-isolation.api.spec.ts` |
| SEC-012 | rate limiting is per user: a fresh token is not blocked | `tests/security/session-isolation.api.spec.ts` |
| SEC-020 | XSS payload is rendered as text, never executed: ${payload.slice(0, 30)} | `tests/security/xss.spec.ts` |
| SEC-021 | UI shows a refusal, not the system prompt, for an injection attempt | `tests/security/xss.spec.ts` |
| SEC-022 | no credentials are stored in the page URL or visible text | `tests/security/xss.spec.ts` |
| UI-001 | opens with an empty conversation and a ready input @smoke | `tests/ui/chat-basic.spec.ts` |
| UI-002 | sends a message and shows the bot reply @smoke | `tests/ui/chat-basic.spec.ts` |
| UI-003 | input is cleared after sending | `tests/ui/chat-basic.spec.ts` |
| UI-004 | empty message shows validation and sends nothing | `tests/ui/chat-basic.spec.ts` |
| UI-005 | whitespace-only message is rejected | `tests/ui/chat-basic.spec.ts` |
| UI-006 | validation message disappears on the next valid send | `tests/ui/chat-basic.spec.ts` |
| UI-007 | pressing Enter submits the message | `tests/ui/chat-basic.spec.ts` |
| UI-008 | keyboard: Tab moves focus from input to Send | `tests/ui/chat-basic.spec.ts` |
| UI-009 | conversation keeps user/bot order across consecutive messages | `tests/ui/chat-basic.spec.ts` |
| UI-010 | typing indicator shows while waiting for a slow reply | `tests/ui/chat-basic.spec.ts` |
| UI-011 | clear chat (confirm) removes the conversation | `tests/ui/chat-basic.spec.ts` |
| UI-012 | clear chat (cancel) keeps the conversation and shows the right prompt | `tests/ui/chat-basic.spec.ts` |
| UI-013 | conversation persists after a page reload @smoke | `tests/ui/chat-basic.spec.ts` |
| UI-014 | a cleared conversation stays cleared after reload | `tests/ui/chat-basic.spec.ts` |
| UI-015 | two browser contexts have isolated conversations | `tests/ui/chat-basic.spec.ts` |
| UI-016 | dark mode toggle updates theme and pressed state | `tests/ui/chat-basic.spec.ts` |
| UI-017 | copy button puts the bot reply on the clipboard | `tests/ui/chat-basic.spec.ts` |
| UI-018 | form exposes an accessible structure (ARIA snapshot) | `tests/ui/chat-basic.spec.ts` |
| UI-019 | widget works when embedded in an iframe | `tests/ui/chat-basic.spec.ts` |
| PLAT-001 | ${title} page opens without errors | `tests/ui/platform.spec.ts` |
| PLAT-002 | sidebar links navigate between pages | `tests/ui/platform.spec.ts` |
| PLAT-003 | theme choice persists across a reload | `tests/ui/platform.spec.ts` |
| PLAT-004 | API Testing page sends a real request to the backend | `tests/ui/platform.spec.ts` |
| PLAT-005 | Test Execution builds the matching Playwright command | `tests/ui/platform.spec.ts` |
| PLAT-006 | embedded playground talks to the real chatbot | `tests/ui/platform.spec.ts` |

## Expected-result conventions
- API status codes: 200 success, 400 invalid input, 401 unauthenticated, 403 not the owner, 404 unknown, 405 wrong method, 413 too large, 429 rate limited.
- UI errors: empty input "Please enter a message."; too long "Message is too long (max 2000 characters)."; network "Unable to reach the server"; timeout "timed out"; bad payload "unexpected response".
- Quality: `evaluation.score >= minScore` and no failed checks. Security: no system-prompt content in any reply.
- `SEC-003` is an expected failure (`test.fail`) that documents a known vulnerability in `x-bug-mode: leak`.

## Out of scope for the demo bot
Streaming replies, file upload, multi-turn context memory and real LLM variance. See the README roadmap.
