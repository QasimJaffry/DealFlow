import {
  actionsReply,
  createMockAiAdapter,
  followUpReply,
  readModelReply,
  summaryReply,
} from "@dealflow/shared";
import type {
  AiSource,
  ExtractActionsInput,
  ExtractActionsOutput,
  FollowUpInput,
  FollowUpOutput,
  SummaryInput,
  SummaryOutput,
  TranscribeInput,
  TranscribeOutput,
} from "@dealflow/shared";

const DEFAULT_MODEL =
  process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";
const DEFAULT_TRANSCRIBE_PROVIDER = process.env.TRANSCRIPTION_PROVIDER ?? "auto";
const DEFAULT_OPENROUTER_TRANSCRIBE_MODEL =
  process.env.OPENROUTER_TRANSCRIBE_MODEL ?? "openai/whisper-1";
const DEFAULT_OPENAI_TRANSCRIBE_MODEL =
  process.env.OPENAI_TRANSCRIBE_MODEL ?? "gpt-4o-mini-transcribe";
const DEFAULT_GROQ_TRANSCRIBE_MODEL =
  process.env.GROQ_TRANSCRIBE_MODEL ?? "whisper-large-v3-turbo";

/** True when a model is configured. Without one the app runs on clearly labelled sample output. */
function hasModel(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

/** One chat call in JSON mode. Throws on any failure: callers report it instead of faking a result. */
async function chatText(system: string, user: string): Promise<string> {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      "X-Title": "Dealflow AI",
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`The AI provider returned ${res.status}`);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("The AI provider returned an empty reply");
  return text;
}

const fromModel: AiSource = { provider: "openrouter", model: DEFAULT_MODEL };
const fromSample: AiSource = { provider: "mock" };

function decodeBase64Audio(base64: string): Uint8Array | null {
  try {
    const normalized = base64.replace(/^data:[^;]+;base64,/, "");
    return Uint8Array.from(Buffer.from(normalized, "base64"));
  } catch {
    return null;
  }
}

type TranscribeProvider = "openrouter" | "openai" | "groq";

function audioExtFromMime(mime: string): string {
  return mime.includes("mp4")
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

async function transcribeWithOpenRouter(
  bytes: Uint8Array,
  mime: string,
): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return "";
  const form = new FormData();
  form.append("model", DEFAULT_OPENROUTER_TRANSCRIBE_MODEL);
  form.append("response_format", "json");
  form.append("file", toAudioBlob(bytes, mime), `recording.${audioExtFromMime(mime)}`);
  const res = await fetch("https://openrouter.ai/api/v1/audio/transcriptions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      "X-Title": "Dealflow AI",
    },
    body: form,
  });
  if (!res.ok) return "";
  const json = (await res.json()) as { text?: string };
  return json.text?.trim() ?? "";
}

async function transcribeWithOpenAi(
  bytes: Uint8Array,
  mime: string,
): Promise<string> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return "";
  const form = new FormData();
  form.append("model", DEFAULT_OPENAI_TRANSCRIBE_MODEL);
  form.append("response_format", "json");
  form.append("file", toAudioBlob(bytes, mime), `recording.${audioExtFromMime(mime)}`);
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  if (!res.ok) return "";
  const json = (await res.json()) as { text?: string };
  return json.text?.trim() ?? "";
}

async function transcribeWithGroq(
  bytes: Uint8Array,
  mime: string,
): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return "";
  const form = new FormData();
  form.append("model", DEFAULT_GROQ_TRANSCRIBE_MODEL);
  form.append("response_format", "json");
  form.append("file", toAudioBlob(bytes, mime), `recording.${audioExtFromMime(mime)}`);
  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  if (!res.ok) return "";
  const json = (await res.json()) as { text?: string };
  return json.text?.trim() ?? "";
}

async function transcribeWithProvider(
  provider: TranscribeProvider,
  bytes: Uint8Array,
  mime: string,
): Promise<string> {
  if (provider === "openai") return transcribeWithOpenAi(bytes, mime);
  if (provider === "groq") return transcribeWithGroq(bytes, mime);
  return transcribeWithOpenRouter(bytes, mime);
}

export async function generateSummaryAi(
  input: SummaryInput,
): Promise<SummaryOutput & AiSource> {
  if (!hasModel()) return { ...(await createMockAiAdapter().generateSummary(input)), ...fromSample };
  const system = `You are a business assistant. Respond with JSON only:
{"concise":"string bullet summary","detailed":"string","confidenceNote":"optional string"}
Rules: Do not invent facts. If unclear, say so in confidenceNote.`;
  const raw = await chatText(system, JSON.stringify(input));
  return { ...readModelReply(summaryReply, raw), ...fromModel };
}

export async function extractActionsAi(
  input: ExtractActionsInput,
): Promise<ExtractActionsOutput & AiSource> {
  if (!hasModel()) return { ...(await createMockAiAdapter().extractActions(input)), ...fromSample };
  const system = `You are a business assistant. JSON only:
{"actions":[{"title":"string","dueHint":"optional"}],"risks":["string"],"blockers":["string"]}
Do not invent commitments. If the notes contain none, return an empty actions list.`;
  const raw = await chatText(system, JSON.stringify(input));
  // An empty list is kept as is. It used to fall back to sample actions,
  // which invented commitments the call never had.
  return { ...readModelReply(actionsReply, raw), ...fromModel };
}

export async function draftFollowUpAi(
  input: FollowUpInput,
): Promise<FollowUpOutput & AiSource> {
  if (!hasModel()) return { ...(await createMockAiAdapter().draftFollowUp(input)), ...fromSample };
  const system = `You are a business assistant. JSON only:
{"draft":"string email or message","suggestedReminder":"optional string"}
Tone: ${input.tone ?? "professional"}. Do not invent facts.`;
  const raw = await chatText(system, JSON.stringify(input));
  return { ...readModelReply(followUpReply, raw), ...fromModel };
}

export async function transcribeAudioAi(
  input: TranscribeInput,
): Promise<TranscribeOutput> {
  const bytes = decodeBase64Audio(input.audioBase64);
  if (!bytes) return { text: "" };

  const mime = input.mimeType?.trim() || "audio/webm";
  const requested = DEFAULT_TRANSCRIBE_PROVIDER;
  const providers: TranscribeProvider[] =
    requested === "openai" || requested === "groq" || requested === "openrouter"
      ? [requested]
      : ["openrouter", "openai", "groq"];

  for (const provider of providers) {
    const text = await transcribeWithProvider(provider, bytes, mime);
    if (text) return { text };
  }
  return { text: "" };
}
