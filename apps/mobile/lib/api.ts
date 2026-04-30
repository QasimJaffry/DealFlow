/**
 * AI runs on the Next.js server (`/api/ai/*`) so OpenRouter stays off the device.
 * Point Expo at that origin: `EXPO_PUBLIC_WEB_API_URL` or `EXPO_PUBLIC_WEB_URL`
 * (e.g. `http://192.168.x.x:3000` from a phone to your dev machine).
 */
export function getWebApiBaseUrl(): string {
  const raw =
    process.env.EXPO_PUBLIC_WEB_API_URL ??
    process.env.EXPO_PUBLIC_WEB_URL ??
    "";
  return raw.replace(/\/$/, "");
}

export async function postAi(
  path:
    | "/api/ai/summary"
    | "/api/ai/actions"
    | "/api/ai/follow-up"
    | "/api/ai/transcribe",
  accessToken: string | undefined,
  body: Record<string, unknown>,
): Promise<Response> {
  const base = getWebApiBaseUrl();
  if (!base) {
    throw new Error(
      "Set EXPO_PUBLIC_WEB_API_URL (or EXPO_PUBLIC_WEB_URL) to your Next.js origin for AI features.",
    );
  }
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return fetch(`${base}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}
