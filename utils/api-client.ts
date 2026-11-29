import type { APIRequestContext, APIResponse } from '@playwright/test';
import { DEMO_USER } from './env';

export interface Timing { endpoint: string; ms: number; status: number }
interface CallOptions { auth?: boolean | string; headers?: Record<string, string> }

/**
 * Thin wrapper around APIRequestContext: handles auth headers and records response times,
 * which the fixture attaches to the report and the dashboard charts.
 */
export class ChatApi {
  token = '';
  readonly timings: Timing[] = [];

  constructor(private readonly request: APIRequestContext) {}

  async login(creds = DEMO_USER): Promise<string> {
    const res = await this.request.post('/api/login', { data: creds });
    this.token = (await res.json()).token;
    return this.token;
  }

  private headers(o: CallOptions) {
    const auth = o.auth ?? true;
    const token = typeof auth === 'string' ? auth : auth ? this.token : '';
    return { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...o.headers };
  }

  private async timed(label: string, call: () => Promise<APIResponse>) {
    const start = performance.now();
    const res = await call();
    this.timings.push({ endpoint: label, ms: Math.round(performance.now() - start), status: res.status() });
    return res;
  }

  get(path: string, o: CallOptions = {}) {
    return this.timed(`GET ${path}`, () => this.request.get(path, { headers: this.headers(o) }));
  }
  /** `data` may be an object (sent as JSON) or a raw string (used to send malformed JSON). */
  post(path: string, data?: unknown, o: CallOptions = {}) {
    const headers = { 'Content-Type': 'application/json', ...this.headers(o) };
    return this.timed(`POST ${path}`, () => this.request.post(path, { headers, data: data as never }));
  }
  put(path: string, data?: unknown, o: CallOptions = {}) {
    return this.timed(`PUT ${path}`, () => this.request.put(path, { headers: this.headers(o), data: data as never }));
  }
  delete(path: string, o: CallOptions = {}) {
    return this.timed(`DELETE ${path}`, () => this.request.delete(path, { headers: this.headers(o) }));
  }
  chat(message: unknown, sessionId?: string, o: CallOptions = {}) {
    return this.post('/api/chat', { message, ...(sessionId ? { sessionId } : {}) }, o);
  }
}
