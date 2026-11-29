import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import fs from 'node:fs';
import path from 'node:path';

interface Row {
  id: string; testId?: string; title: string; suite: string; file: string; startTime: string; expectedFailure: boolean; project: string; category: string; tags: string[];
  status: 'passed' | 'failed' | 'skipped' | 'flaky'; durationMs: number; retries: number;
  error?: string; errorDetail?: string; score?: number;
  evaluation?: Record<string, unknown>; // full response-evaluation attachment (prompt, reply, rules, checks)
}

type Counts = { passed: number; failed: number; flaky: number; skipped: number };
const emptyCounts = (): Counts => ({ passed: 0, failed: 0, flaky: 0, skipped: 0 });

/**
 * Custom reporter: writes a compact reports/results.json (and a rolling history.json)
 * that the dashboard reads. Implements Playwright's Reporter interface.
 */
function group(tests: Row[], key: (t: Row) => string) {
  const out: Record<string, Counts> = {};
  for (const t of tests) out[key(t)] ??= emptyCounts(), out[key(t)][t.status]++;
  return out;
}

export default class ResultsReporter implements Reporter {
  private rows = new Map<string, Row>();
  private timings: { endpoint: string; ms: number; status: number }[] = [];
  private startedAt = Date.now();
  private readonly outDir: string;

  constructor(options: { outputDir?: string } = {}) {
    this.outDir = path.resolve(options.outputDir ?? 'reports');
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const outcome = test.outcome(); // expected | unexpected | flaky | skipped
    const status: Row['status'] =
      outcome === 'skipped' ? 'skipped' : outcome === 'flaky' ? 'flaky' : outcome === 'unexpected' ? 'failed' : 'passed';

    let score: number | undefined;
    let evaluation: Record<string, unknown> | undefined;
    for (const a of result.attachments) {
      if (!a.body) continue;
      try {
        if (a.name === 'evaluation') { evaluation = JSON.parse(a.body.toString()); score = evaluation?.score as number; }
        if (a.name === 'api-timing') this.timings.push(...JSON.parse(a.body.toString()));
      } catch { /* ignore malformed attachment */ }
    }
    const rel = path.relative(process.cwd(), test.location.file).split(path.sep);
    this.rows.set(`${test.id}`, {
      id: test.id,
      testId: test.title.match(/^[A-Z]+-\d+/)?.[0],
      title: test.title,
      suite: test.parent.title,
      startTime: result.startTime.toISOString(),
      expectedFailure: test.expectedStatus === 'failed',
      file: rel.join('/'),
      project: test.parent.project()?.name ?? '',
      category: rel[0] === 'tests' ? rel[1] : 'other',
      tags: test.tags,
      status,
      durationMs: result.duration,
      retries: result.retry,
      error: result.error?.message?.split('\n')[0],
      errorDetail: result.error?.message?.slice(0, 2000),
      score,
      evaluation,
    });
  }

  onEnd(result: FullResult) {
    const tests = [...this.rows.values()];
    const count = (s: Row['status']) => tests.filter((t) => t.status === s).length;
    const summary = {
      generatedAt: new Date().toISOString(),
      status: result.status,
      durationMs: Date.now() - this.startedAt,
      total: tests.length,
      passed: count('passed'),
      failed: count('failed'),
      flaky: count('flaky'),
      skipped: count('skipped'),
      projects: [...new Set(tests.map((t) => t.project))],
      byCategory: group(tests, (t) => t.category),
      byProject: group(tests, (t) => t.project),
      avgApiMs: this.timings.length ? Math.round(this.timings.reduce((a, t) => a + t.ms, 0) / this.timings.length) : null,
      failedTests: tests.filter((t) => t.status === 'failed').map((t) => t.title),
      flakyTests: tests.filter((t) => t.status === 'flaky').map((t) => t.title),
    };
    fs.mkdirSync(this.outDir, { recursive: true });
    fs.writeFileSync(path.join(this.outDir, 'results.json'), JSON.stringify({ summary, tests, apiTimings: this.timings }, null, 2));

    const historyFile = path.join(this.outDir, 'history.json');
    let history: unknown[] = [];
    try { history = JSON.parse(fs.readFileSync(historyFile, 'utf8')); } catch { /* first run */ }
    fs.writeFileSync(historyFile, JSON.stringify([...history, summary].slice(-30), null, 2));
  }
}
