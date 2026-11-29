import 'dotenv/config';

/** Single source of truth for the application under test. */
export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
export const DEMO_USER = { username: 'demo', password: 'demo123' };
export const MAX_MESSAGE_LENGTH = 2000;
