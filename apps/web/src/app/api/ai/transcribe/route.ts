import { createRateLimiter, envInt, HttpError, LIMITS, transcribeBody } from "@/lib/ai/guard";
import { transcribeAudioAi } from "@/lib/ai/openrouter";
import { aiRoute } from "@/lib/ai/route-handler";

// Audio is the expensive call, so it gets a tighter budget than the text routes.
const limiter = createRateLimiter({
  limit: envInt("AI_TRANSCRIBE_RATE_LIMIT_PER_MIN", 6),
  windowMs: 60_000,
});

export const POST = aiRoute({
  name: "transcribe",
  schema: transcribeBody,
  maxBodyBytes: LIMITS.audioBodyBytes,
  limiter,
  run: async (input) => {
    const out = await transcribeAudioAi(input);
    if (!out.data.text) {
      throw new HttpError(502, "Transcription unavailable for this audio.");
    }
    return out;
  },
});
