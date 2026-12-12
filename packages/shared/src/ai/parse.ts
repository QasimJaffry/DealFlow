import { z } from "zod";

/**
 * Model replies are checked here before anything is shown or saved.
 * A reply that fails is an error the caller reports, never something to paper over with sample text.
 */

/** Pull the JSON object out of a model reply, with or without ```json fences or chatter around it. */
export function parseModelJson(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : trimmed;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("Model reply had no JSON object");
  try {
    return JSON.parse(body.slice(start, end + 1));
  } catch {
    throw new Error("Model reply was not valid JSON");
  }
}

const text = z.string().trim();
const optionalText = text
  .optional()
  .nullable()
  .transform((v) => (v ? v : undefined));

export const summaryReply = z.object({
  concise: text.min(1),
  detailed: text.min(1),
  confidenceNote: optionalText,
});

/** Zero actions is a valid answer: a call with no commitments has nothing to extract. */
export const actionsReply = z.object({
  actions: z
    .array(z.object({ title: text.min(1).max(300), dueHint: optionalText }))
    .max(25)
    .default([]),
  risks: z.array(text.min(1)).max(25).default([]),
  blockers: z.array(text.min(1)).max(25).default([]),
});

export const followUpReply = z.object({
  draft: text.min(1).max(8000),
  suggestedReminder: optionalText,
});

/** Parse a reply and check it against a schema, with an error message a user can read. */
export function readModelReply<T>(schema: z.ZodType<T, z.ZodTypeDef, unknown>, raw: string): T {
  const result = schema.safeParse(parseModelJson(raw));
  if (!result.success) {
    const first = result.error.issues[0];
    throw new Error(`Model reply was missing ${first?.path.join(".") || "fields"}`);
  }
  return result.data;
}
