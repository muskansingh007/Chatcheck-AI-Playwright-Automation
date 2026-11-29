# ChatCheck: AI Chatbot Testing Framework

A Playwright + TypeScript framework that tests an AI chatbot end to end: UI, API, response quality,
negative/edge cases and security. It ships with its own deterministic demo chatbot so every test is
reproducible, and it is built so the same suites can later point at a real LLM-powered bot.

**79 browser tests × 3 browsers + 35 mobile tests + 51 API/unit tests = 323 test executions** (`npx playwright test --list` prints the exact count).

## Highlights

| Area | What it demonstrates |
|---|---|
| UI automation | Page Object Model, role-based locators, auto-waiting, dialogs, iframes, keyboard, clipboard, ARIA snapshots, multiple browser contexts |
| Response quality | Rule-based scoring instead of exact string matching (keywords, relevance, length, completeness, consistency, forbidden content) |
| Negative testing | Network abort/offline, timeouts, malformed and unexpected responses via `page.route`, expired-token recovery, 2,000+ character input, emoji/unicode/HTML input |
| API testing | `APIRequestContext`, Zod schema validation, auth, status codes, response-time budgets, GET/POST/PUT/DELETE, parallel requests |
| Security | Prompt injection, system-prompt leakage, sensitive-data requests, XSS rendering, cross-user session isolation, rate limiting |
| Reporting | HTML report, JSON, JUnit, a custom reporter, screenshots, video and traces on failure |
| Platform UI | A premium dark/light chatbot UI and an 11-page quality dashboard built from real run data |
| CI/CD | GitHub Actions: typecheck, per-browser matrix, nightly run, artifacts |

## The ChatCheck platform UI

Start everything with `npm start`:

- **Chatbot** at http://localhost:3000: conversation sidebar, quick prompts, avatars, timestamps, copy, rename, clear, theme switch.
- **Dashboard** at http://localhost:3000/dashboard: sidebar navigation with 11 pages.

| Page | What it shows (all from real data) |
|---|---|
| Overview | Summary cards, run trend, daily pass/fail, duration, browser comparison, suite distribution, recent executions and failures, quick actions |
| Chatbot Playground | The real chatbot embedded in the dashboard |
| Test Suites | Every executed test with description, category, tags, browser, status and duration; search and filters; details and re-run command |
| Test Execution | A command builder (scope, browser, repeat, headed) and presets. Tests run in your terminal; the dashboard never launches processes |
| API Testing | Send real requests to the chatbot API: method, path, body, auth, headers, status, timing, response |
| Response Quality | Validator output recorded by the tests: prompt, reply, keyword matches, length, score, checks |
| Security Center | Results grouped by scenario (injection, leakage simulation, isolation, rate limit, XSS, auth) with a clear "passing is not proof of security" notice |
| Test Analytics | Pass/fail trend, duration, API response times, flaky tracking, browser and suite comparison, failure distribution; date and category filters |
| Reports | Links and downloads for the HTML, JSON, JUnit and custom reports plus run history |
| Settings | Theme, dashboard preferences, application and environment info, browser configuration |
| Documentation | These Markdown docs, rendered in the app |

Every metric is read from `reports/results.json` and `reports/history.json` (written by `reporters/results-reporter.ts`).
Before the first run, pages show an empty state instead of placeholder numbers: run `npm test` once.
The conversation list in the chatbot is stored in the browser only, because the API has no "list sessions" endpoint.

Generate the screenshots below with `npm run screenshots` (needs Chromium installed):

| | |
|---|---|
| ![Chatbot](docs/screenshots/chatbot.png) | ![Overview](docs/screenshots/overview.png) |
| ![Test suites](docs/screenshots/suites.png) | ![API testing](docs/screenshots/api.png) |
| ![Response quality](docs/screenshots/quality.png) | ![Security center](docs/screenshots/security.png) |
| ![Analytics](docs/screenshots/analytics.png) | ![Reports](docs/screenshots/reports.png) |

## Quick start

```bash
npm install
npx playwright install --with-deps     # downloads Chromium, Firefox, WebKit
cp .env.example .env                   # optional
npm test                               # starts the demo bot automatically, runs everything
npm run report                         # opens the HTML report
```

Run the platform yourself with `npm start`, then open http://localhost:3000 (chatbot) and
http://localhost:3000/dashboard (dashboard). Run `npm test` first so the dashboard has data.

| Command | Purpose |
|---|---|
| `npm run test:smoke` | Only tests tagged `@smoke` |
| `npm run test:api` | API, security-API and validator unit tests (no browser needed) |
| `npm run test:security` | All `@security` tests |
| `npm run test:chromium` / `test:headed` | One browser, optionally visible |
| `npm run test:ui-mode` | Playwright UI mode (time-travel debugging) |
| `npm run test:debug` | Inspector with step-through |
| `npm run test:repeat` | Quality tests ×5 to measure consistency/flakiness |
| `npm run screenshots` | Capture the README screenshots |
| `npm run codegen` | Record selectors against the demo bot |
| `npm run typecheck` | TypeScript compile check |

## Project structure

```
ChatCheck/
├── chatbot-app/            Demo chatbot (zero-dependency Node server + HTML/CSS/JS UI)
│   ├── server.js           REST API, auth, rate limit, session ownership, static hosting for dashboard/reports/docs
│   └── public/             index.html, style.css, script.js, embed.html (iframe host)
├── pages/ChatPage.ts       Page Object Model
├── fixtures/               Custom fixtures (chatPage, chatApi, validator, minScore option) + custom matchers
├── utils/                  response-validator, api-client, Zod schemas, custom matchers, env
├── test-data/              prompts.json, expected-responses.json (data-driven inputs)
├── tests/
│   ├── ui/                 Core chat flows
│   ├── api/                Health/auth, chat, session lifecycle
│   ├── response-validation/ Quality tests + validator unit tests
│   ├── negative/           Edge cases and failure injection
│   ├── security/           Injection, leakage, XSS, isolation, rate limit
│   └── integration/        API ↔ UI consistency
├── reporters/              Custom reporter that feeds the dashboard
├── dashboard/              Quality platform UI (vanilla ES modules, no build step)
│   ├── index.html, css/    Shell, shared design tokens (base.css) and styles
│   └── js/                 app.js router, ui.js/charts.js/markdown.js helpers, pages/*.js (one per page)
├── scripts/screenshots.mjs Generates the README screenshots
├── docs/                   Architecture, test scenarios, interview guide
└── .github/workflows/      CI pipeline
```

## Test selection and tags

File naming decides which project runs a file: `*.api.spec.ts`, `tests/api/**` and `*.unit.spec.ts` run in the
browserless `api` project; everything else runs in Chromium, Firefox and WebKit (and `tests/ui` also on a Pixel 7).

Tags: `@smoke`, `@ui`, `@api`, `@quality`, `@negative`, `@security`, `@integration`, `@unit`.
Example: `npx playwright test --grep "@security" --project=chromium`.

## Response evaluation (non-deterministic output)

`utils/response-validator.ts` scores a reply against rules defined in JSON:

```json
{ "anyOfKeywords": ["$10", "$25"], "allOfKeywords": ["month"], "relevanceTerms": ["plan", "month"], "minRelevance": 0.5 }
```

Checks: not empty, complete sentence, length bounds, any/all keywords, forbidden content, relevance, fallback detection.
The result (`score`, per-check detail) is attached to every test as `evaluation` JSON and shown on the dashboard.
`minScore` (env `MIN_SCORE`) lets you relax the threshold when you move to a real LLM, e.g. `MIN_SCORE=0.8`.

## Demo chatbot API

| Method | Path | Notes |
|---|---|---|
| POST | `/api/login` | `{username:"demo", password:"demo123"}` → bearer token |
| POST | `/api/chat` | Auth required. `{message, sessionId?}`; 400 invalid, 413 over 2,000 chars, 429 rate limited |
| GET | `/api/sessions/:id/history` | Owner only (403 otherwise) |
| PUT | `/api/sessions/:id` | Rename: `{title}` |
| DELETE | `/api/sessions/:id/history` | 204 |
| GET | `/api/health` | Public |
| GET | `/api/platform/info` | Public, read-only, non-secret metadata (version, limits, report files) used by the dashboard |

Test-only request headers (so tests control the environment without restarting the server):
`x-test-delay: <ms>`, `x-test-rate-limit: <n>`, `x-bug-mode: leak` (simulates a vulnerable bot).

## Debugging a failing test

1. Read the failure in the terminal: the assertion message names the check and shows the reply.
2. `npm run report`: open the failed test to see screenshot, video, the `evaluation`, `transcript` and `page-errors` attachments.
3. Open the trace: `npx playwright show-trace reports/test-results/<test>/trace.zip` (traces are captured on first retry; force with `--trace on`).
4. Reproduce interactively: `npx playwright test -g "UI-013" --project=chromium --debug` or `--ui`.
5. Run it 10×: `--repeat-each=10` to tell a real bug from a flaky test.

## CI/CD

`.github/workflows/playwright.yml` runs on push, PR, nightly and manually: typecheck → a matrix of
`api / chromium / firefox / webkit / mobile-chrome` → reports uploaded as artifacts. In CI, retries are 2,
`forbidOnly` is on and flaky tests fail the build (`failOnFlakyTests`).

## Testing a real LLM chatbot

1. Set `BASE_URL` to your own (or authorised) deployment; drop the `webServer` block or keep it for local runs only.
2. Update locators in `pages/ChatPage.ts` and the API calls in `utils/api-client.ts`; tests stay unchanged.
3. Replace exact `expected-responses.json` rules with keyword/relevance rules and set `MIN_SCORE=0.8`.
4. Use `--repeat-each` and the consistency check to measure variability. Never run security tests against systems you do not own or have permission to test.
