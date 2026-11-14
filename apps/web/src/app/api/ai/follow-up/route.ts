import { createRateLimiter, envInt, followUpBody, LIMITS } from "@/lib/ai/guard";
import { draftFollowUpAi } from "@/lib/ai/openrouter";
import { aiRoute } from "@/lib/ai/route-handler";

const limiter = createRateLimiter({ limit: envInt("AI_RATE_LIMIT_PER_MIN", 20), windowMs: 60_000 });

export const POST = aiRoute({
  name: "follow-up",
  schema: followUpBody,
  maxBodyBytes: LIMITS.textBodyBytes,
  limiter,
  run: draftFollowUpAi,
});
