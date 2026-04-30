import Link from "next/link";
import { TrendingUp, Users, Sparkles } from "lucide-react";
import {
  demoActiveDealsCount,
  demoAiDraftsThisWeek,
  demoClientsCount,
} from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/ui/stat-card";

export default function AiPage() {
  const fixture = isOfflineDemo();

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <PageHeader
        title="AI workspace"
        description="Summaries, action extraction, and follow-up drafts run on the server. Results are tied to your deal notes and appear on the timeline."
      />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">
          Shortcuts
        </span>
        <Link href="/deals" className="link-chip">Deals →</Link>
        <Link href="/tasks" className="link-chip">Tasks →</Link>
        <Link href="/clients" className="link-chip">Clients →</Link>
      </div>

      {fixture && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Active deals" value={demoActiveDealsCount()} icon={TrendingUp} />
          <StatCard label="Clients" value={demoClientsCount()} icon={Users} />
          <StatCard label="AI drafts (week)" value={demoAiDraftsThisWeek()} icon={Sparkles} accent />
        </div>
      )}

      <div className="surface-panel overflow-hidden">
        <div className="border-b border-border px-6 py-4 sm:px-8">
          <div className="flex items-center gap-2">
            <Sparkles size={14} strokeWidth={2} className="text-accent" />
            <p className="text-sm font-semibold text-foreground">Where to use AI</p>
          </div>
        </div>
        <ul className="space-y-3 p-6 text-sm leading-relaxed text-muted sm:p-8">
          <li className="flex gap-3">
            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/50 mt-2" />
            <span>
              Open any{" "}
              <Link href="/deals" className="prose-link">deal</Link>{" "}
              and add a note — then run summary, extract actions, or draft a
              follow-up. Results stay on the deal timeline.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted/40 mt-2" />
            <span>
              AI never auto-sends email or mutates core deal fields without your
              action.
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
