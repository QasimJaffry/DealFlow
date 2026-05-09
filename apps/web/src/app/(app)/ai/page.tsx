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
    <div className="mx-auto max-w-3xl page-stack">
      <PageHeader
        title="AI workspace"
        description="Generate executive summaries, extract next actions, and draft stakeholder follow-ups from notes or Whisper transcripts."
      />

      <div className="surface-panel p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Shortcuts</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <Link href="/deals" className="link-chip">Deals →</Link>
          <Link href="/tasks" className="link-chip">Tasks →</Link>
          <Link href="/clients" className="link-chip">Clients →</Link>
        </div>
      </div>

      {fixture && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Active deals" value={demoActiveDealsCount()} icon={TrendingUp} />
          <StatCard label="Clients" value={demoClientsCount()} icon={Users} />
          <StatCard label="AI drafts (week)" value={demoAiDraftsThisWeek()} icon={Sparkles} accent />
        </div>
      )}

      <section className="section-stack">
        <div className="panel-header">
          <div className="flex items-center gap-2">
            <Sparkles size={14} strokeWidth={2} className="text-accent" />
            <p className="text-sm font-semibold text-foreground">Feature showcase</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <article className="feature-card">
            <p className="text-sm font-semibold text-foreground">Deal summarization</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Turn long meeting notes into concise executive recaps with clear decisions and risks.
            </p>
          </article>
          <article className="feature-card">
            <p className="text-sm font-semibold text-foreground">Action extraction</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Convert raw notes into next steps, owners, and due-date suggestions for fast execution.
            </p>
          </article>
          <article className="feature-card">
            <p className="text-sm font-semibold text-foreground">Draft follow-ups</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Draft polished follow-up emails to buying committees while keeping final approval in your hands.
            </p>
          </article>
          <article className="feature-card">
            <p className="text-sm font-semibold text-foreground">Whisper-ready workflow</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Use transcript text as input and instantly map key moments into tasks, reminders, and timeline updates.
            </p>
          </article>
        </div>
      </section>

      <div className="surface-panel p-6 text-sm leading-relaxed text-muted">
        Open any <Link href="/deals" className="prose-link">deal</Link> and add a note to run summary,
        extract actions, or draft a follow-up. Results are tied to your activity timeline.
      </div>
    </div>
  );
}
