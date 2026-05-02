"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import {
  getSupabaseBrowser,
  isOfflineDemoClient,
} from "@/lib/supabase/client";

type Form = { workspaceName: string };

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || "workspace"}-${suffix}`;
}

export default function OnboardingPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const supabase = useMemo(() => getSupabaseBrowser(), []);

  const form = useForm<Form>({
    defaultValues: { workspaceName: "" },
  });

  async function onSubmit(values: Form) {
    setError(null);
    if (values.workspaceName.trim().length < 2) {
      form.setError("workspaceName", { message: "At least 2 characters" });
      return;
    }
    if (!supabase) {
      setError("Unable to complete this step right now.");
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace("/login");
      return;
    }

    const slug = slugify(values.workspaceName);

    const { data: ws, error: wsError } = await supabase
      .from("workspaces")
      .insert({
        name: values.workspaceName,
        slug,
        owner_id: user.id,
      })
      .select("id")
      .single();

    if (wsError || !ws) {
      setError(wsError?.message ?? "Could not create workspace.");
      return;
    }

    const { error: memError } = await supabase.from("workspace_members").insert({
      workspace_id: ws.id,
      user_id: user.id,
      role: "owner",
    });

    if (memError) {
      setError(memError.message);
      return;
    }

    await supabase
      .from("profiles")
      .update({ workspace_id: ws.id })
      .eq("id", user.id);

    router.replace("/dashboard");
    router.refresh();
  }

  if (!supabase) {
    if (isOfflineDemoClient()) {
      return (
        <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-4 py-16">
          <div className="surface-modal max-w-md p-8 text-center sm:p-10">
            <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-foreground sm:text-2xl">
              Workspace setup
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Create an organization workspace after you sign in. You can keep
              exploring the app from your dashboard in the meantime.
            </p>
            <Link
              href="/dashboard"
              className="mt-8 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-accent px-8 text-sm font-semibold text-white transition hover:bg-accent/90"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      );
    }
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background px-6">
        <p className="max-w-sm text-center text-muted leading-relaxed">
          This step isn&apos;t available right now.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-12 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))]">
      <div className="surface-modal w-full max-w-[420px] p-8 sm:p-10">
        <div className="mb-6 flex items-center gap-2">
          <BrandMark size={22} className="shrink-0 ring-1 ring-black/[0.06]" />
          <span className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-tight text-foreground/60">
            Dealflow AI
          </span>
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-foreground sm:text-3xl">
          Name your workspace
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          You can invite teammates later. This groups all clients and deals.
        </p>
        <form
          className="mt-8 space-y-5"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Workspace name
            </label>
            <input
              className="input-field"
              placeholder="e.g. Northwind Studio"
              {...form.register("workspaceName")}
            />
            {form.formState.errors.workspaceName && (
              <p className="mt-1.5 text-xs text-danger">
                {form.formState.errors.workspaceName.message}
              </p>
            )}
          </div>
          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <Button
            type="submit"
            className="w-full min-h-[48px] text-base"
            disabled={form.formState.isSubmitting}
          >
            Continue
          </Button>
        </form>
        <Link
          href="/"
          className="mt-8 block text-center text-sm text-muted transition hover:text-foreground"
        >
          ← Back to home
        </Link>
      </div>
    </div>
  );
}
