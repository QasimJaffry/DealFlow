import { createRateLimiter, envInt, LIMITS, summaryBody } from "@/lib/ai/guard";
import { generateSummaryAi } from "@/lib/ai/openrouter";
import { aiRoute } from "@/lib/ai/route-handler";

const limiter = createRateLimiter({ limit: envInt("AI_RATE_LIMIT_PER_MIN", 20), windowMs: 60_000 });

export const POST = aiRoute({
  name: "summary",
  schema: summaryBody,
  maxBodyBytes: LIMITS.textBodyBytes,
  limiter,
  run: generateSummaryAi,
});
