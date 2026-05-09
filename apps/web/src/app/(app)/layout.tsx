import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabaseServer } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { PREVIEW_AUTH_COOKIE } from "@/lib/preview-auth";

export default async function AppAreaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (isOfflineDemo()) {
    const cookieStore = await cookies();
    const previewAuth = cookieStore.get(PREVIEW_AUTH_COOKIE)?.value === "1";
    if (!previewAuth) {
      redirect("/login");
    }
    return <AppShell>{children}</AppShell>;
  }

  const supabase = await getSupabaseServer();

  if (!supabase) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-6 py-16 text-center sm:px-8">
        <div className="surface-modal max-w-md p-10">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-foreground">
            Something went wrong
          </h1>
          <p className="mt-4 text-muted leading-relaxed">
            We couldn&apos;t open the app. Please try again later.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex min-h-[44px] items-center justify-center text-sm font-semibold text-support underline-offset-4 hover:underline"
          >
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return <AppShell>{children}</AppShell>;
}
