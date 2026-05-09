"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { setPreviewAuthCookie } from "@/lib/preview-auth";

type Form = {
  email: string;
  password: string;
  fullName?: string;
};

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const mode = params.get("mode") === "signup" ? "signup" : "signin";
  const [error, setError] = useState<string | null>(null);
  const supabase = useMemo(() => getSupabaseBrowser(), []);

  const form = useForm<Form>({
    defaultValues: { email: "", password: "", fullName: "" },
  });

  async function onSubmit(values: Form) {
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      form.setError("email", { message: "Valid email required" });
      return;
    }
    if (values.password.length < 8) {
      form.setError("password", { message: "Min 8 characters" });
      return;
    }
    if (!supabase) {
      setPreviewAuthCookie(values.email, values.fullName);
      router.replace("/dashboard");
      router.refresh();
      return;
    }
    if (mode === "signup") {
      const { error: e } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: { full_name: values.fullName ?? "" },
        },
      });
      if (e) {
        setError(e.message);
        return;
      }
      router.replace("/onboarding");
      router.refresh();
      return;
    }
    const { error: e } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    if (e) {
      setError(e.message);
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  if (!supabase) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-12 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))]">
        <div className="surface-modal w-full max-w-[420px] p-8 sm:p-10">
          <div className="mb-7 flex items-center gap-2">
            <BrandMark size={22} className="shrink-0 ring-1 ring-black/[0.06]" />
            <span className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-tight text-foreground/60">
              Dealflow AI
            </span>
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-foreground sm:text-3xl">
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {mode === "signup"
              ? "Create your workspace account to continue."
              : "Sign in to continue to your workspace."}
          </p>
          <form
            className="mt-8 space-y-5"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            {mode === "signup" && (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Full name
                </label>
                <input
                  className="input-field"
                  {...form.register("fullName")}
                />
              </div>
            )}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-muted">
                Email
              </label>
              <input
                type="email"
                autoComplete="email"
                className="input-field"
                {...form.register("email")}
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-muted">
                Password (min 8 chars)
              </label>
              <input
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                className="input-field"
                {...form.register("password")}
              />
            </div>
            <Button
              type="submit"
              className="mt-2 w-full min-h-[48px] text-base"
              disabled={form.formState.isSubmitting}
            >
              {mode === "signup" ? "Create account" : "Sign in"}
            </Button>
          </form>
          <p className="mt-8 text-center text-sm text-muted">
            {mode === "signup" ? (
              <>
                Already have an account?{" "}
                <Link href="/login" className="prose-link">
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New here?{" "}
                <Link href="/login?mode=signup" className="prose-link">
                  Create an account
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-12 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))]">
      <div className="surface-modal w-full max-w-[420px] p-8 sm:p-10">
        <div className="mb-7 flex items-center gap-2">
          <BrandMark size={22} className="shrink-0 ring-1 ring-black/[0.06]" />
          <span className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-tight text-foreground/60">
            Dealflow AI
          </span>
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-foreground sm:text-3xl">
          {mode === "signup" ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {mode === "signup"
            ? "Start your Dealflow workspace."
            : "Sign in to continue."}
        </p>
        <form
          className="mt-8 space-y-5"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          {mode === "signup" && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-muted">
                Full name
              </label>
              <input
                className="input-field"
                {...form.register("fullName")}
              />
            </div>
          )}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Email
            </label>
            <input
              type="email"
              autoComplete="email"
              className="input-field"
              {...form.register("email")}
            />
            {form.formState.errors.email && (
              <p className="mt-1.5 text-xs text-danger">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Password (min 8 chars)
            </label>
            <input
              type="password"
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              className="input-field"
              {...form.register("password")}
            />
            {form.formState.errors.password && (
              <p className="mt-1.5 text-xs text-danger">
                {form.formState.errors.password.message}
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
            className="mt-2 w-full min-h-[48px] text-base"
            disabled={form.formState.isSubmitting}
          >
            {mode === "signup" ? "Create account" : "Sign in"}
          </Button>
        </form>
        <p className="mt-8 text-center text-sm text-muted">
          {mode === "signup" ? (
            <>
              Already have an account?{" "}
              <Link href="/login" className="prose-link">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link href="/login?mode=signup" className="prose-link">
                Create an account
              </Link>
            </>
          )}
        </p>
        <Link
          href="/"
          className="mt-6 block text-center text-xs text-muted transition hover:text-foreground"
        >
          ← Back to home
        </Link>
      </div>
    </div>
  );
}
