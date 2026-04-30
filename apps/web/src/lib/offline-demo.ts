/** True when the data backend is not wired — serve the app from local fixtures. */
export function isOfflineDemo(): boolean {
  return (
    !process.env.NEXT_PUBLIC_SUPABASE_URL?.length ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length
  );
}
