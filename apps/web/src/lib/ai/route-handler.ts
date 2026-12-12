import { NextResponse } from "next/server";
import type { z } from "zod/v3";
import { getUserForApiRoute } from "@/lib/supabase/api-route-auth";
import { HttpError, readJsonBody, type RateLimiter } from "./guard";
import { logAi } from "./log";
import type { AiResult } from "./openrouter";

interface AiRouteConfig<S extends z.ZodTypeAny, T> {
  /** Used in logs only. */
  name: string;
  schema: S;
  maxBodyBytes: number;
  limiter: RateLimiter;
  run: (input: z.output<S>) => Promise<AiResult<T>>;
}

function err(status: number, message: string, headers?: Record<string, string>) {
  return NextResponse.json({ error: message }, { status, headers });
}

/**
 * Shared pipeline for /api/ai/*: config check (503) -> auth (401) -> per-user rate limit (429) ->
 * bounded body read (400/413) -> schema validation (400) -> run. Order matters: unauthenticated
 * callers never cost a body read, and rate-limited callers never cost an upstream AI call.
 *
 * The response body is exactly the AI output (clients render it verbatim). `X-AI-Source` says
 * which engine produced it: "mock" only when no model is configured. A failed model call is a
 * 502 with a readable reason, never a sample dressed up as a result.
 */
export function aiRoute<S extends z.ZodTypeAny, T>(cfg: AiRouteConfig<S, T>) {
  return async function POST(req: Request): Promise<Response> {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return err(503, "Service unavailable");
    }
    const { user } = await getUserForApiRoute(req);
    if (!user) return err(401, "Unauthorized");

    const rl = cfg.limiter.check(user.id);
    if (!rl.ok) {
      logAi("warn", "rate_limited", { route: cfg.name });
      return err(429, "Too many requests. Please wait a moment and try again.", {
        "Retry-After": String(rl.retryAfterSec),
      });
    }

    const started = Date.now();
    try {
      const raw = await readJsonBody(req, cfg.maxBodyBytes);
      const parsed = cfg.schema.safeParse(raw);
      if (!parsed.success) {
        const first = parsed.error.issues[0];
        return err(400, first?.message ?? "Invalid request");
      }
      const out = await cfg.run(parsed.data);
      logAi("info", "ai_request", {
        route: cfg.name,
        source: out.source,
        fallback: out.fallbackReason,
        ms: Date.now() - started,
      });
      return NextResponse.json(out.data, { headers: { "X-AI-Source": out.source } });
    } catch (e) {
      if (e instanceof HttpError) return err(e.status, e.message, e.headers);
      logAi("error", "route_unhandled", {
        route: cfg.name,
        error: e instanceof Error ? e.name : "unknown",
        ms: Date.now() - started,
      });
      return err(500, "Internal error");
    }
  };
}
