import { z } from 'zod';

/** Zod schemas describe the API contract; one failing field gives a precise error message. */
export const HealthSchema = z.object({ status: z.literal('ok'), uptime: z.number().nonnegative() });
export const LoginSchema = z.object({ token: z.string().startsWith('tok_'), expiresIn: z.number().positive() });
export const ChatReplySchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  reply: z.string().min(1),
  timestamp: z.iso.datetime(),
});
export const HistorySchema = z.object({
  sessionId: z.string(),
  title: z.string(),
  messages: z.array(
    z.object({ id: z.string(), role: z.enum(['user', 'bot']), text: z.string(), timestamp: z.iso.datetime() }),
  ),
});
export const ErrorSchema = z.object({ error: z.string().min(1) });
