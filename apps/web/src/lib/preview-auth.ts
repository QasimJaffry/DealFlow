export const PREVIEW_AUTH_COOKIE = "df_preview_auth";
export const PREVIEW_EMAIL_COOKIE = "df_preview_email";
export const PREVIEW_NAME_COOKIE = "df_preview_name";

export function setPreviewAuthCookie(email?: string, fullName?: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${PREVIEW_AUTH_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
  if (email) {
    document.cookie = `${PREVIEW_EMAIL_COOKIE}=${encodeURIComponent(email)}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
  }
  if (fullName) {
    document.cookie = `${PREVIEW_NAME_COOKIE}=${encodeURIComponent(fullName)}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
  }
}

export function clearPreviewAuthCookie() {
  if (typeof document === "undefined") return;
  document.cookie = `${PREVIEW_AUTH_COOKIE}=; path=/; max-age=0; samesite=lax`;
  document.cookie = `${PREVIEW_EMAIL_COOKIE}=; path=/; max-age=0; samesite=lax`;
  document.cookie = `${PREVIEW_NAME_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

export function readPreviewIdentity(): { email: string | null; fullName: string | null } {
  if (typeof document === "undefined") return { email: null, fullName: null };
  const pairs = document.cookie.split(";").map((v) => v.trim());
  const get = (key: string) =>
    pairs.find((p) => p.startsWith(`${key}=`))?.split("=")[1] ?? null;
  const email = get(PREVIEW_EMAIL_COOKIE);
  const fullName = get(PREVIEW_NAME_COOKIE);
  return {
    email: email ? decodeURIComponent(email) : null,
    fullName: fullName ? decodeURIComponent(fullName) : null,
  };
}
