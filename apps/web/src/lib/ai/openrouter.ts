import { createMockAiAdapter } from "@dealflow/shared";
import type {
  ExtractActionsInput,
  ExtractActionsOutput,
  FollowUpInput,
  FollowUpOutput,
  SummaryInput,
  SummaryOutput,
  TranscribeInput,
  TranscribeOutput,
} from "@dealflow/shared";
import { z } from "zod/v3";
import { envInt, HttpError, TONES } from "./guard";
import { logAi, logAiOnce } from "./log";

const DEFAULT_MODEL = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";
const DEFAULT_TRANSCRIBE_PROVIDER = process.env.TRANSCRIPTION_PROVIDER ?? "auto";
const DEFAULT_OPENROUTER_TRANSCRIBE_MODEL =
  process.env.OPENROUTER_TRANSCRIBE_MODEL ?? "openai/whisper-1";
const DEFAULT_OPENAI_TRANSCRIBE_MODEL =
  process.env.OPENAI_TRANSCRIBE_MODEL ?? "gpt-4o-mini-transcribe";
const DEFAULT_GROQ_TRANSCRIBE_MODEL =
  process.env.GROQ_TRANSCRIBE_MODEL ?? "whisper-large-v3-turbo";

/** Upstream deadlines. Read per call so they can be tuned without a rebuild. */
const chatTimeoutMs = () => envInt("AI_CHAT_TIMEOUT_MS", 25_000);
const transcribeTimeoutMs = () => envInt("AI_TRANSCRIBE_TIMEOUT_MS", 45_000);

// ── result types ─────────────────────────────────────────────────────────────────────────────
export type AiFailureReason =
  | "no_api_key"
  | "timeout"
  | "network_error"
  | "http_error"
  | "empty_response"
  | "invalid_json"
  | "invalid_shape";

export type AiSource = "openrouter" | "openai" | "groq" | "mock" | "none";

/** `source: "mock"` means the live model was NOT used; `fallbackReason` says why. */
export interface AiResult<T> {
  data: T;
  source: AiSource;
  fallbackReason?: AiFailureReason;
}

type ChatOutcome<T> = { ok: true; value: T } | { ok: false; reason: AiFailureReason };

// ── model output schemas (models return arbitrary JSON; never trust its shape) ───────────────
const text = z.string().trim().min(1);
/** Models sometimes return bullet lists as arrays where we asked for a string. */
const looseText = z.union([text, z.array(z.string().trim().min(1)).min(1)]).transform((v) =>
  Array.isArray(v) ? v.map((s) => `• ${s}`).join("\n") : v,
);
const optionalText = z
  .string()
  .nullish()
  .transform((v) => v?.trim() || undefined);
const stringList = z.array(z.string().trim().min(1)).default([]);

const summarySchema = z.object({
  concise: looseText,
  detailed: looseText,
  confidenceNote: optionalText,
});
const actionsSchema = z.object({
  // Zero actions is a valid answer: a call with no commitments has nothing to extract.
  actions: z.array(z.object({ title: text, dueHint: optionalText })).default([]),
  risks: stringList,
  blockers: stringList,
});
const followUpSchema = z.object({
  draft: text,
  suggestedReminder: optionalText,
});

// ── transport ────────────────────────────────────────────────────────────────────────────────
function isTimeout(e: unknown): boolean {
  return e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
}

/**
 * Upstream error bodies can echo user input (e.g. moderation errors quote the flagged text), so only
 * the status and a machine error code are ever logged, never the message or metadata.
 */
async function upstreamErrorCode(res: Response): Promise<string | number | undefined> {
  try {
    const j = (await res.json()) as { error?: { code?: string | number } };
    return j?.error?.code;
  } catch {
    return undefined;
  }
}

/** Accepts bare JSON, ```json fenced blocks, and JSON surrounded by chatter. Throws on failure. */
export function extractJson(raw: string): unknown {
  let s = raw.trim();
  const fenced = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) s = fenced[1];
  if (!s.startsWith("{")) {
    const a = s.indexOf("{");
    const b = s.lastIndexOf("}");
    if (a !== -1 && b > a) s = s.slice(a, b + 1);
  }
  return JSON.parse(s);
}

async function chatJson<T>(
  op: string,
  system: string,
  user: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<ChatOutcome<T>> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    logAiOnce("openrouter_key", "openrouter_key_missing", { effect: "serving mock AI output" });
    return { ok: false, reason: "no_api_key" };
  }

  const started = Date.now();
  let res: Response;
  let body: string;
  try {
    res = await fetchWithTimeout(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
          "X-Title": "Dealflow AI",
        },
        body: JSON.stringify({
          model: DEFAULT_MODEL,
          temperature: 0.2,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      },
      chatTimeoutMs(),
    );
    if (!res.ok) {
      logAi("error", "chat_http_error", {
        op,
        status: res.status,
        code: await upstreamErrorCode(res),
        ms: Date.now() - started,
      });
      return { ok: false, reason: "http_error" };
    }
    body = await res.text();
  } catch (e) {
    const reason: AiFailureReason = isTimeout(e) ? "timeout" : "network_error";
    logAi("error", "chat_request_failed", {
      op,
      reason,
      ms: Date.now() - started,
      error: e instanceof Error ? e.name : "unknown",
    });
    return { ok: false, reason };
  }

  let content: string | undefined;
  try {
    content = (JSON.parse(body) as { choices?: Array<{ message?: { content?: string } }> }).choices?.[0]
      ?.message?.content;
  } catch {
    logAi("error", "chat_bad_envelope", { op });
    return { ok: false, reason: "invalid_json" };
  }
  if (!content?.trim()) {
    logAi("error", "chat_empty_response", { op });
    return { ok: false, reason: "empty_response" };
  }

  let json: unknown;
  try {
    json = extractJson(content);
  } catch {
    logAi("error", "chat_invalid_json", { op, chars: content.length });
    return { ok: false, reason: "invalid_json" };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    // field paths only: never log values
    logAi("error", "chat_invalid_shape", {
      op,
      fields: parsed.error.issues.map((i) => i.path.join(".") || "(root)"),
    });
    return { ok: false, reason: "invalid_shape" };
  }
  return { ok: true, value: parsed.data };
}

/** Readable reasons for the 502 a route returns when the live model fails. */
const FAILURE_MESSAGES: Record<AiFailureReason, string> = {
  no_api_key: "No AI model is configured",
  http_error: "The AI provider returned an error. Try again.",
  network_error: "Couldn't reach the AI provider. Try again.",
  timeout: "The AI provider took too long. Try again.",
  empty_response: "The AI provider returned an empty reply. Try again.",
  invalid_json: "The AI reply wasn't readable. Try again.",
  invalid_shape: "The AI reply was missing fields. Try again.",
};

/**
 * Sample output is only for running without a key, and it says so in the response header.
 * When a key is set and the call fails, the route reports the failure: sample text at that
 * point would be shown, and saved, as if the model had written it.
 */
async function liveOrSample<T>(out: ChatOutcome<T>, sample: () => Promise<T>): Promise<AiResult<T>> {
  if (out.ok) return { data: out.value, source: "openrouter" };
  if (out.reason === "no_api_key") return { data: await sample(), source: "mock", fallbackReason: out.reason };
  throw new HttpError(502, FAILURE_MESSAGES[out.reason] ?? "AI request failed");
}

// ── text generation ──────────────────────────────────────────────────────────────────────────
export async function generateSummaryAi(input: SummaryInput): Promise<AiResult<SummaryOutput>> {
  const system = `You are a business assistant. Respond with JSON only:
{"concise":"string bullet summary","detailed":"string","confidenceNote":"optional string"}
Rules: Do not invent facts. If unclear, say so in confidenceNote.`;
  const out = await chatJson("summary", system, JSON.stringify(input), summarySchema);
  return liveOrSample(out, () => createMockAiAdapter().generateSummary(input));
}

export async function extractActionsAi(
  input: ExtractActionsInput,
): Promise<AiResult<ExtractActionsOutput>> {
  const system = `You are a business assistant. JSON only:
{"actions":[{"title":"string","dueHint":"optional"}],"risks":["string"],"blockers":["string"]}
Do not invent commitments. If the notes contain none, return an empty actions list.`;
  const out = await chatJson("actions", system, JSON.stringify(input), actionsSchema);
  return liveOrSample(out, () => createMockAiAdapter().extractActions(input));
}

export async function draftFollowUpAi(input: FollowUpInput): Promise<AiResult<FollowUpOutput>> {
  // The tone is interpolated into the system prompt: allow only the closed set, whatever the caller passed.
  const tone = (TONES as readonly string[]).includes(input.tone ?? "") ? input.tone : "professional";
  const system = `You are a business assistant. JSON only:
{"draft":"string email or message","suggestedReminder":"optional string"}
Tone: ${tone}. Do not invent facts.`;
  const out = await chatJson("follow_up", system, JSON.stringify(input), followUpSchema);
  return liveOrSample(out, () => createMockAiAdapter().draftFollowUp(input));
}

// ── transcription ────────────────────────────────────────────────────────────────────────────
type TranscribeProvider = "openrouter" | "openai" | "groq";

const TRANSCRIBERS: Record<
  TranscribeProvider,
  { url: string; keyEnv: string; model: string; headers: () => Record<string, string> }
> = {
  openrouter: {
    url: "https://openrouter.ai/api/v1/audio/transcriptions",
    keyEnv: "OPENROUTER_API_KEY",
    model: DEFAULT_OPENROUTER_TRANSCRIBE_MODEL,
    headers: () => ({
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      "X-Title": "Dealflow AI",
    }),
  },
  openai: {
    url: "https://api.openai.com/v1/audio/transcriptions",
    keyEnv: "OPENAI_API_KEY",
    model: DEFAULT_OPENAI_TRANSCRIBE_MODEL,
    headers: () => ({}),
  },
  groq: {
    url: "https://api.groq.com/openai/v1/audio/transcriptions",
    keyEnv: "GROQ_API_KEY",
    model: DEFAULT_GROQ_TRANSCRIBE_MODEL,
    headers: () => ({}),
  },
};

function decodeBase64Audio(base64: string): Uint8Array | null {
  const normalized = base64.replace(/^data:[^;]+(?:;[^;,]+)*;base64,/i, "").replace(/\s+/g, "");
  const bytes = Uint8Array.from(Buffer.from(normalized, "base64"));
  return bytes.length > 0 ? bytes : null;
}

function audioExtFromMime(mime: string): string {
  return mime.includes("mp4") || mime.includes("m4a")
    ? "m4a"
    : mime.includes("mpeg")
      ? "mp3"
      : mime.includes("wav")
        ? "wav"
        : "webm";
}

function toAudioBlob(bytes: Uint8Array, mime: string): Blob {
  const audioBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  return new Blob([audioBuffer], { type: mime });
}

type TranscribeOutcome = { ok: true; text: string } | { ok: false; reason: AiFailureReason | "no_api_key" };

async function transcribeWith(
  provider: TranscribeProvider,
  bytes: Uint8Array,
  mime: string,
): Promise<TranscribeOutcome> {
  const cfg = TRANSCRIBERS[provider];
  const key = process.env[cfg.keyEnv];
  if (!key) return { ok: false, reason: "no_api_key" };

  const form = new FormData();
  form.append("model", cfg.model);
  form.append("response_format", "json");
  form.append("file", toAudioBlob(bytes, mime), `recording.${audioExtFromMime(mime)}`);

  const started = Date.now();
  try {
    const res = await fetchWithTimeout(
      cfg.url,
      { method: "POST", headers: { Authorization: `Bearer ${key}`, ...cfg.headers() }, body: form },
      transcribeTimeoutMs(),
    );
    if (!res.ok) {
      logAi("error", "transcribe_http_error", {
        provider,
        status: res.status,
        code: await upstreamErrorCode(res),
        ms: Date.now() - started,
      });
      return { ok: false, reason: "http_error" };
    }
    const json = (await res.json()) as { text?: string };
    const t = typeof json.text === "string" ? json.text.trim() : "";
    if (!t) {
      logAi("warn", "transcribe_empty", { provider, ms: Date.now() - started });
      return { ok: false, reason: "empty_response" };
    }
    return { ok: true, text: t };
  } catch (e) {
    const reason: AiFailureReason = isTimeout(e) ? "timeout" : "network_error";
    logAi("error", "transcribe_request_failed", {
      provider,
      reason,
      ms: Date.now() - started,
      error: e instanceof Error ? e.name : "unknown",
    });
    return { ok: false, reason };
  }
}

export async function transcribeAudioAi(
  input: TranscribeInput,
): Promise<AiResult<TranscribeOutput>> {
  const bytes = decodeBase64Audio(input.audioBase64);
  if (!bytes) return { data: { text: "" }, source: "none", fallbackReason: "empty_response" };

  const mime = input.mimeType?.trim() || "audio/webm";
  const requested = DEFAULT_TRANSCRIBE_PROVIDER;
  const providers: TranscribeProvider[] =
    requested === "openai" || requested === "groq" || requested === "openrouter"
      ? [requested]
      : ["openrouter", "openai", "groq"];

  let lastReason: AiFailureReason = "no_api_key";
  for (const provider of providers) {
    const r = await transcribeWith(provider, bytes, mime);
    if (r.ok) return { data: { text: r.text }, source: provider };
    if (r.reason === "no_api_key") {
      logAiOnce(`transcribe_key_${provider}`, "transcribe_provider_unconfigured", { provider });
    } else {
      lastReason = r.reason;
    }
  }
  return { data: { text: "" }, source: "none", fallbackReason: lastReason };
}
