import type { SupabaseClient } from "@supabase/supabase-js";

export async function getWorkspaceId(
  supabase: SupabaseClient,
): Promise<string | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  return (profile?.workspace_id as string | undefined) ?? null;
}
