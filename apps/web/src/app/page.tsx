import Link from "next/link";
import { TrendingUp, AlertCircle, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import {
  demoActiveDealsCount,
  demoAiDraftsThisWeek,
  demoOverdueTasksCount,
} from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";

export default async function HomePage() {
  const fixture = isOfflineDemo();
  const overdueCount = fixture ? demoOverdueTasksCount() : 0;
  const activeStr = fixture ? String(demoActiveDealsCount()) : "—";
  const overdueStr = fixture ? String(overdueCount) : "—";
  const aiStr = fixture ? String(demoAiDraftsThisWeek()) : "—";

  return (
    <div className="min-h-[100dvh] bg-background">
      <div className="mx-auto flex min-h-[100dvh] max-w-7xl flex-col justify-center gap-16 px-4 py-16 sm:px-6 sm:py-20 lg:flex-row lg:items-center lg:gap-20 lg:px-10 lg:py-28">
        <div className="flex-1 space-y-8">
          <div className="flex items-center gap-3.5">
            <BrandMark size={40} className="ring-1 ring-black/[0.06]" />
            <p className="text-lg font-semibold tracking-wide text-accent sm:text-xl">
              Dealflow AI
            </p>
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem]">
            Capture every conversation.
            <span className="mt-2 block text-accent">
              Turn it into action.
            </span>
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
            A practical workspace for leads, clients, deals, and follow-ups —
            with AI summaries and next steps that stay grounded in what you
            actually said.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/dashboard">
              <Button className="min-h-[48px] min-w-[148px] px-6 text-base">
                Open workspace
              </Button>
            </Link>
            <Link href="/login">
              <Button
                variant="secondary"
                className="min-h-[48px] min-w-[120px] px-6 text-base"
              >
                Sign in
              </Button>
            </Link>
            <Link href="/login?mode=signup">
              <Button
                variant="secondary"
                className="min-h-[48px] min-w-[160px] px-6 text-base"
              >
                Create account
              </Button>
            </Link>
          </div>
        </div>

        <div className="surface-modal flex-1 overflow-hidden">
          <div className="border-b border-border px-8 py-5 sm:px-10">
            <p className="font-[family-name:var(--font-display)] text-base font-semibold text-foreground">
              Pipeline snapshot
            </p>
          </div>
          <ul className="divide-y divide-border/70 px-8 py-2 sm:px-10">
            <li className="flex items-center justify-between gap-4 py-4">
              <span className="flex items-center gap-2.5 text-sm text-muted">
                <TrendingUp size={13} className="shrink-0 text-muted/50" strokeWidth={2} />
                Active deals
              </span>
              <span className="text-lg font-semibold tabular-nums text-foreground">
                {activeStr}
              </span>
            </li>
            <li className="flex items-center justify-between gap-4 py-4">
              <span className="flex items-center gap-2.5 text-sm text-muted">
                <AlertCircle
                  size={13}
                  strokeWidth={2}
                  className={`shrink-0 ${fixture && overdueCount > 0 ? "text-danger/60" : "text-muted/50"}`}
                />
                Overdue tasks
              </span>
              <span
                className={`text-lg font-semibold tabular-nums ${fixture && overdueCount > 0 ? "text-danger" : "text-foreground"}`}
              >
                {overdueStr}
              </span>
            </li>
            <li className="flex items-center justify-between gap-4 py-4">
              <span className="flex items-center gap-2.5 text-sm text-muted">
                <Sparkles size={13} className="shrink-0 text-accent/50" strokeWidth={2} />
                AI drafts this week
              </span>
              <span className="text-lg font-semibold tabular-nums text-accent">
                {aiStr}
              </span>
            </li>
          </ul>
          <div className="px-8 pb-7 pt-1 sm:px-10">
            <p className="text-xs leading-relaxed text-muted">
              {fixture
                ? "Numbers reflect your current pipeline."
                : "Open the workspace to see your pipeline metrics."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
