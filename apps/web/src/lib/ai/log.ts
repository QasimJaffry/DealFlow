/**
 * Structured server logs for the AI routes. One JSON object per line so they are greppable in any
 * log drain. NEVER pass user content (notes, transcripts, audio, drafts) in `fields`: log only
 * operation names, providers, status codes, durations and error classes.
 */
type Level = "info" | "warn" | "error";

export function logAi(level: Level, event: string, fields: Record<string, unknown> = {}): void {
  const line = JSON.stringify({ ts: new Date().toISOString(), scope: "ai", event, ...fields });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

const warned = new Set<string>();
/** Log a configuration problem once per process instead of on every request. */
export function logAiOnce(key: string, event: string, fields: Record<string, unknown> = {}): void {
  if (warned.has(key)) return;
  warned.add(key);
  logAi("warn", event, fields);
}

/** Test hook. */
export function resetLogAiOnce(): void {
  warned.clear();
}
