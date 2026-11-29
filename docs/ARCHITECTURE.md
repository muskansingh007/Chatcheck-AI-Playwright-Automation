# Architecture

## Layers

```
 tests/*.spec.ts            what is verified (readable, no selectors, no raw HTTP)
      │  uses
 fixtures/chatbot.fixture   test setup/teardown: chatPage, chatApi, validator, minScore
      │  builds
 pages/ChatPage.ts   utils/api-client.ts   utils/response-validator.ts   utils/schemas.ts
      │  talks to
 chatbot-app (demo)  ── or ──  any chatbot reachable at BASE_URL
```

## Key decisions

| Decision | Reason |
|---|---|
| Demo bot in plain Node with no dependencies | Deterministic replies make failures meaningful; `npm start` is enough to run it |
| Test-only headers (`x-test-delay`, `x-test-rate-limit`, `x-bug-mode`) | Tests set up slow, abusive or vulnerable scenarios per request, so parallel tests never interfere |
| Rule-based evaluator, not string equality | Real LLM output varies; facts, relevance and safety are what matter |
| Evaluator has its own unit tests | A test oracle must be trusted before it judges the bot |
| Projects split by file name (`api` vs browsers) | API/unit tests need no browser, which keeps CI fast and cheap |
| Zod schemas | One contract definition; failures name the exact field |
| Custom reporter writes `results.json` + `history.json` | Decouples the dashboard from Playwright's internal formats |
| `page.route` for failure injection | Network errors, 500s and malformed bodies are reproduced without changing the server |
| Session ownership on the server | Makes cross-user isolation a real, testable security property |

## Playwright features and where they live

| Feature | Location |
|---|---|
| Page Object Model | `pages/ChatPage.ts` |
| Custom fixtures, option fixture (`minScore`) | `fixtures/chatbot.fixture.ts` |
| `expect.extend` custom matchers | `utils/custom-matchers.ts` |
| `beforeAll/afterAll`, serial mode | `tests/api/session-crud.api.spec.ts` |
| `afterEach` attachments | `tests/ui/chat-basic.spec.ts` |
| `test.step` | `UI-009` |
| `expect.soft`, `expect.poll`, `toPass` | `QUAL-002`, `INT-002`, `INT-004` |
| `page.route` fulfill/abort/continue, `setOffline` | `tests/negative/edge-cases.spec.ts` |
| Multiple contexts, `frameLocator`, dialogs, clipboard | `UI-015`, `UI-019`, `UI-011/012`, `UI-017` |
| `toMatchAriaSnapshot` | `UI-018` |
| `test.fail`, `test.skip`, tags | `SEC-003`, `UI-017`, all describes |
| Data-driven / parameterised tests | `test-data/*.json` consumed by quality, API, negative and security specs |
| Projects, retries, parallelism, `webServer`, `failOnFlakyTests` | `playwright.config.ts` |
| Custom reporter, HTML/JSON/JUnit reporters | `reporters/`, config |
| Trace, screenshot, video | config `use` block |
| `--repeat-each`, `--grep`, `--ui`, `--debug` | `package.json` scripts |

## Platform UI (dashboard)

Vanilla ES modules, no build step and no dependencies. `dashboard/js/app.js` owns routing (`#/page`), the shell, theme and global actions;
each page is a lazily imported module in `pages/` that exports `render(root, ctx)`. Shared pieces: `ui.js` (escaping, badges, tables, modal, toasts),
`charts.js` (SVG charts coloured by CSS variables), `markdown.js` (safe renderer for the docs page) and `css/base.css` (design tokens shared with the chatbot).

| Decision | Reason |
|---|---|
| Data comes only from `reports/*.json` and the API | Honest metrics; empty states until a run exists |
| The reporter records suite, start time, evaluation attachment and per-category/browser counts | Lets the pages show real analytics without parsing Playwright's internal formats |
| No in-browser test runner | Spawning processes from HTTP would need a hardened runner; the page builds copyable commands instead |
| `GET /api/platform/info` (new, read-only) | Reports page needs to know which report files exist; Settings needs environment info. No secrets are returned |
| The static server mounts `/dashboard`, `/reports`, `/docs` separately with traversal checks | Reports and docs are served read-only from their own directories |
| Chat avatars/timestamps drawn with CSS pseudo-elements; no SVG inside the conversation log | Existing locators (`toHaveText` on message items, XSS check on `img, script, svg`) keep working unchanged |
| Conversation list kept in `localStorage` | The API cannot list sessions; the UI says so |

## Data flow for reporting

Tests attach `evaluation` and `api-timing` JSON → `ResultsReporter.onTestEnd` collects them →
`onEnd` writes `reports/results.json` and appends to `reports/history.json` → the demo server serves both →
the dashboard pages render summary, categories, scores, timings, security results, failures and trends.
