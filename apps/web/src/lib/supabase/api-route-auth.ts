import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { getSupabaseServer } from "@/lib/supabase/server";

/**
 * Resolve the current user for Route Handlers: cookie session (browser) or
 * Authorization: Bearer <access_token> (native apps, curl).
 */
export async function getUserForApiRoute(
  req: Request,
): Promise<{ user: User | null; supabase: SupabaseClient | null }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return { user: null, supabase: null };
  }

  const cookieClient = await getSupabaseServer();
  if (cookieClient) {
    const {
      data: { user },
    } = await cookieClient.auth.getUser();
    if (user) {
      return { user, supabase: cookieClient };
    }
  }

  const authHeader = req.headers.get("authorization");
  const token = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (!token) {
    return { user: null, supabase: null };
  }

  const supabase = createClient(url, key, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    return { user: null, supabase: null };
  }

  return { user, supabase };
}
