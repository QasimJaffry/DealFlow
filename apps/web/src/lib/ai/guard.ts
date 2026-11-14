import { z } from "zod/v3";

/** Request and field limits for /api/ai/*. Tune here; the tests pin the behaviour, not the numbers. */
export const LIMITS = {
  rawText: 20_000, // chars of note / transcript text per request
  context: 500,
  title: 200,
  stage: 100,
  lastSummary: 5_000,
  /** Base64 characters of audio (about 0.75 bytes each, so roughly 7.5 MB). Hosts may impose a lower body limit. */
  audioBase64: 10_000_000,
  /** Hard cap on bytes read from the wire, checked before and while reading the body. */
  textBodyBytes: 256 * 1024,
  audioBodyBytes: 10_000_000 + 4_096,
} as const;

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly headers: Record<string, string> = {},
  ) {
    super(message);
  }
}

/**
 * Read and parse a JSON body with a hard byte cap. The cap is enforced on the Content-Length header
 * AND while streaming, so a chunked request with no (or a lying) Content-Length cannot buffer an
 * unbounded body in memory.
 */
export async function readJsonBody(req: Request, maxBytes: number): Promise<unknown> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new HttpError(413, "Request body too large");
  }
  if (!req.body) throw new HttpError(400, "A JSON body is required");

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new HttpError(413, "Request body too large");
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(buf));
  } catch {
    throw new HttpError(400, "Body must be valid JSON");
  }
}

// ── request schemas ──────────────────────────────────────────────────────────────────────────
const reqText = (name: string, max: number) =>
  z
    .string({ required_error: `${name} required`, invalid_type_error: `${name} must be a string` })
    .trim()
    .min(1, `${name} required`)
    .max(max, `${name} is too long (max ${max} characters)`);

/** Optional text: absent, null and blank all become undefined. */
const optText = (name: string, max: number) =>
  z
    .string({ invalid_type_error: `${name} must be a string` })
    .trim()
    .max(max, `${name} is too long (max ${max} characters)`)
    .nullish()
    .transform((v) => v || undefined);

export const TONES = ["professional", "warm", "direct"] as const;
export type Tone = (typeof TONES)[number];

export const summaryBody = z.object({
  rawText: reqText("rawText", LIMITS.rawText),
  dealTitle: optText("dealTitle", LIMITS.title),
  clientName: optText("clientName", LIMITS.title),
  stage: optText("stage", LIMITS.stage),
});

export const actionsBody = z.object({
  rawText: reqText("rawText", LIMITS.rawText),
  context: optText("context", LIMITS.context),
});

export const followUpBody = z.object({
  rawText: reqText("rawText", LIMITS.rawText),
  // Interpolated into the system prompt downstream, so it must be a closed set, never free text.
  tone: z
    .enum(TONES, { errorMap: () => ({ message: `tone must be one of ${TONES.join(", ")}` }) })
    .nullish()
    .transform((v) => v ?? undefined),
  lastSummary: optText("lastSummary", LIMITS.lastSummary),
});

const AUDIO_MIME = /^audio\/[a-z0-9.+-]+(\s*;\s*[a-z0-9=._,+-]+)*$/i;
const BASE64 = /^(?:data:audio\/[a-z0-9.+-]+(?:;[a-z0-9=._,+-]+)*;base64,)?[A-Za-z0-9+/_\-\s]+={0,2}\s*$/i;

export const transcribeBody = z.object({
  audioBase64: z
    .string({ required_error: "audioBase64 required", invalid_type_error: "audioBase64 must be a string" })
    .trim()
    .min(1, "audioBase64 required")
    .max(LIMITS.audioBase64, "Audio is too large. Trim the recording (about 7 MB maximum) and try again.")
    .regex(BASE64, "audioBase64 must be base64-encoded audio"),
  // Clients may send "" (blob.type is empty for some picked files): treat as the default.
  mimeType: z
    .string({ invalid_type_error: "mimeType must be a string" })
    .trim()
    .max(100)
    .nullish()
    .transform((v) => v || "audio/webm")
    .refine((v) => AUDIO_MIME.test(v), "mimeType must be an audio/* type"),
});

// ── rate limiting ────────────────────────────────────────────────────────────────────────────
export interface RateLimiter {
  check(key: string): { ok: true } | { ok: false; retryAfterSec: number };
}

/**
 * Sliding-window-log limiter held in process memory. BEST EFFORT: on serverless or multi-instance
 * hosts each instance counts separately, so the real ceiling is limit x instances. It still caps
 * runaway loops and a single noisy client. For a hard global limit, implement `RateLimiter` over a
 * shared store (Redis / Upstash) and pass it to `aiRoute`.
 */
export function createRateLimiter(opts: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
  now?: () => number;
}): RateLimiter {
  const { limit, windowMs, maxKeys = 10_000, now = Date.now } = opts;
  const hits = new Map<string, number[]>();

  function evict(t: number) {
    for (const [k, ts] of hits) {
      if (ts[ts.length - 1] <= t - windowMs) hits.delete(k);
    }
    // still over budget: drop the least-recently-used keys (Map preserves insertion order)
    for (const k of hits.keys()) {
      if (hits.size <= maxKeys) break;
      hits.delete(k);
    }
  }

  return {
    check(key) {
      const t = now();
      const recent = (hits.get(key) ?? []).filter((x) => x > t - windowMs);
      if (recent.length >= limit) {
        hits.delete(key);
        hits.set(key, recent); // refresh LRU position without adding a hit
        return { ok: false, retryAfterSec: Math.max(1, Math.ceil((recent[0] + windowMs - t) / 1000)) };
      }
      recent.push(t);
      hits.delete(key);
      hits.set(key, recent);
      if (hits.size > maxKeys) evict(t);
      return { ok: true };
    },
  };
}

/** Parse a positive integer env override, falling back to the default on anything else. */
export function envInt(name: string, fallback: number): number {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}
