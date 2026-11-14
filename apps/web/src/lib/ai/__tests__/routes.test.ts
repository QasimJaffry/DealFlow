import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ user: { id: "user-1" } as { id: string } | null }));
vi.mock("@/lib/supabase/api-route-auth", () => ({
  getUserForApiRoute: vi.fn(async () => ({ user: auth.user, supabase: null })),
}));
const ai = vi.hoisted(() => ({
  summary: vi.fn(),
  transcribe: vi.fn(),
}));
vi.mock("@/lib/ai/openrouter", () => ({
  generateSummaryAi: ai.summary,
  extractActionsAi: vi.fn(),
  draftFollowUpAi: vi.fn(),
  transcribeAudioAi: ai.transcribe,
}));

import { POST as summary } from "@/app/api/ai/summary/route";
import { POST as transcribe } from "@/app/api/ai/transcribe/route";
import { LIMITS } from "@/lib/ai/guard";

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://x/api/ai/summary", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://supabase.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  auth.user = { id: `user-${Math.random()}` }; // fresh rate-limit bucket per test
  ai.summary.mockReset().mockResolvedValue({ data: { concise: "c", detailed: "d" }, source: "openrouter" });
  ai.transcribe.mockReset().mockResolvedValue({ data: { text: "hello" }, source: "openrouter" });
});

describe("summary route", () => {
  it("200 with the AI output as the body and the source in a header", async () => {
    const res = await summary(post({ rawText: "notes", dealTitle: "D", clientName: undefined, stage: "won" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ concise: "c", detailed: "d" });
    expect(res.headers.get("x-ai-source")).toBe("openrouter");
    expect(ai.summary).toHaveBeenCalledWith({ rawText: "notes", dealTitle: "D", clientName: undefined, stage: "won" });
  });

  it("reports mock fallback via header", async () => {
    ai.summary.mockResolvedValue({ data: { concise: "m", detailed: "m" }, source: "mock", fallbackReason: "timeout" });
    const res = await summary(post({ rawText: "x" }));
    expect(res.headers.get("x-ai-source")).toBe("mock");
  });

  it("503 when Supabase env is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect((await summary(post({ rawText: "x" }))).status).toBe(503);
  });

  it("401 when unauthenticated, before reading the body or calling AI", async () => {
    auth.user = null;
    expect((await summary(post({ rawText: "x" }))).status).toBe(401);
    expect(ai.summary).not.toHaveBeenCalled();
  });

  it.each([
    ["invalid JSON", "{broken"],
    ["missing rawText", {}],
    ["blank rawText", { rawText: "   " }],
    ["non-string rawText", { rawText: 12 }],
    ["array body", []],
  ])("400 on %s", async (_n, body) => {
    const res = await summary(post(body as never));
    expect(res.status).toBe(400);
    expect(ai.summary).not.toHaveBeenCalled();
  });

  it("400 on over-long rawText, not a 500", async () => {
    const res = await summary(post({ rawText: "a".repeat(LIMITS.rawText + 1) }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/too long/);
  });

  it("413 on a huge declared body", async () => {
    const res = await summary(post({ rawText: "x" }, { "content-length": String(LIMITS.textBodyBytes + 1) }));
    expect(res.status).toBe(413);
  });

  it("429 with Retry-After after the per-user limit, and other users unaffected", async () => {
    const uid = auth.user!.id;
    let last: Response | undefined;
    for (let i = 0; i < 25; i++) last = await summary(post({ rawText: "x" }));
    expect(last!.status).toBe(429);
    expect(Number(last!.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(ai.summary.mock.calls.length).toBe(20); // blocked calls never reached the model
    auth.user = { id: uid + "-other" };
    expect((await summary(post({ rawText: "x" }))).status).toBe(200);
  });

  it("500 (generic message) if the AI layer throws unexpectedly", async () => {
    ai.summary.mockRejectedValue(new Error("db password=hunter2"));
    const res = await summary(post({ rawText: "x" }));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("hunter2");
  });
});

describe("transcribe route", () => {
  const audioReq = (b: unknown) => post(b);

  it("200 with text", async () => {
    const res = await transcribe(audioReq({ audioBase64: "QUJD", mimeType: "audio/webm" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ text: "hello" });
  });

  it("502 when no provider produced text (previous behaviour kept)", async () => {
    ai.transcribe.mockResolvedValue({ data: { text: "" }, source: "none", fallbackReason: "http_error" });
    expect((await transcribe(audioReq({ audioBase64: "QUJD" }))).status).toBe(502);
  });

  it("400 on non-audio mime and non-base64 payloads", async () => {
    expect((await transcribe(audioReq({ audioBase64: "QUJD", mimeType: "text/html" }))).status).toBe(400);
    expect((await transcribe(audioReq({ audioBase64: "<script>" }))).status).toBe(400);
    expect(ai.transcribe).not.toHaveBeenCalled();
  });

  it("413 for audio above the body cap", async () => {
    const res = await transcribe(
      post({ audioBase64: "QUJD" }, { "content-length": String(LIMITS.audioBodyBytes + 1) }),
    );
    expect(res.status).toBe(413);
  });

  it("has a tighter rate limit than text routes", async () => {
    let last: Response | undefined;
    for (let i = 0; i < 8; i++) last = await transcribe(audioReq({ audioBase64: "QUJD" }));
    expect(last!.status).toBe(429);
    expect(ai.transcribe).toHaveBeenCalledTimes(6);
  });
});
