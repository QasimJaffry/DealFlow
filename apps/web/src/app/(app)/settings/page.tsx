"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Building2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getSupabaseBrowser,
  isOfflineDemoClient,
} from "@/lib/supabase/client";
import { demoWorkspaceSnapshot } from "@/lib/demo-fixtures";
import { PageHeader } from "@/components/page-header";
import { clearPreviewAuthCookie } from "@/lib/preview-auth";

export default function SettingsPage() {
  const router = useRouter();
  const supabase = useMemo(() => getSupabaseBrowser(), []);
  const [msg, setMsg] = useState<string | null>(null);
  const offlineDemo = useMemo(() => isOfflineDemoClient(), []);

  async function signOut() {
    setMsg(null);
    if (offlineDemo) {
      clearPreviewAuthCookie();
      router.replace("/login");
      router.refresh();
      return;
    }
    if (!supabase) {
      setMsg("Sign-in is unavailable right now.");
      return;
    }
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-2xl page-stack">
      <PageHeader
        title="Settings"
        description="Workspace profile, plan details, and session controls."
      />

      {offlineDemo && (
        <section className="surface-panel overflow-hidden">
          <div className="panel-header sm:px-8">
            <h2 className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
              <Building2 size={14} strokeWidth={2} className="text-muted" />
              Workspace
            </h2>
          </div>
          <dl className="space-y-0 p-6 text-sm text-muted sm:p-8">
            {(
              [
                ["Name", demoWorkspaceSnapshot.name],
                ["Plan", demoWorkspaceSnapshot.plan],
                ["Members", String(demoWorkspaceSnapshot.memberCount)],
                ["Your role", demoWorkspaceSnapshot.yourRole],
              ] as [string, string][]
            ).map(([label, val], i, arr) => (
              <div
                key={label}
                className={`flex justify-between gap-4 py-3 ${i < arr.length - 1 ? "border-b border-border/60" : ""}`}
              >
                <dt>{label}</dt>
                <dd className="text-right font-medium text-foreground">{val}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="surface-panel overflow-hidden">
        <div className="panel-header sm:px-8">
          <h2 className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
            <LogOut size={14} strokeWidth={2} className="text-muted" />
            Session
          </h2>
        </div>
        <div className="p-6 sm:p-8">
          <p className="text-sm leading-relaxed text-muted">
            {offlineDemo
              ? "You are viewing a Premium workspace preview on this device."
              : "Sign out on this device."}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-6 min-h-[44px]"
            onClick={() => void signOut()}
          >
            Sign out
          </Button>
          {msg && (
            <p className="mt-4 text-sm text-danger" role="alert">
              {msg}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
