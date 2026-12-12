import { actionsBody, createRateLimiter, envInt, LIMITS } from "@/lib/ai/guard";
import { extractActionsAi } from "@/lib/ai/openrouter";
import { aiRoute } from "@/lib/ai/route-handler";

const limiter = createRateLimiter({ limit: envInt("AI_RATE_LIMIT_PER_MIN", 20), windowMs: 60_000 });

export const POST = aiRoute({
  name: "actions",
  schema: actionsBody,
  maxBodyBytes: LIMITS.textBodyBytes,
  limiter,
  run: extractActionsAi,
});
