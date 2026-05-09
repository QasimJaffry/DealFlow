"use client";

import { DEAL_STAGE_LABELS } from "@dealflow/shared";
import Link from "next/link";
import { demoDealDetailForId } from "@/lib/demo-fixtures";
import { Button } from "@/components/ui/button";

const labelClass =
  "text-xs font-semibold uppercase tracking-wide text-muted";

export function FixtureDealDetail({ dealId }: { dealId: string }) {
  const d = demoDealDetailForId(dealId);
  if (!d) {
    return (
      <div className="space-y-4">
        <p className="text-muted">We couldn&apos;t find that deal.</p>
        <Link href="/deals" className="text-sm text-support hover:underline">
          ← All deals
        </Link>
      </div>
    );
  }

  const fieldReadonly = "input-field cursor-default opacity-90";

  return (
    <div className="space-y-10 lg:space-y-12">
      <header className="border-b border-border/50 pb-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          <div className="relative min-w-0 space-y-3 pl-5 sm:pl-7">
            <span
              className="pointer-events-none absolute bottom-0 left-0 top-0 w-1 rounded-sm bg-accent"
              aria-hidden
            />
            <Link
              href="/deals"
              className="text-xs font-semibold uppercase tracking-[0.18em] text-support hover:underline"
            >
              ← All deals
            </Link>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-foreground sm:text-[2.35rem] sm:leading-[1.12]">
              {d.title}
            </h1>
            <p className="text-base leading-relaxed text-muted">
              {d.clientName} · {DEAL_STAGE_LABELS[d.stage]} · {d.priority}{" "}
              priority
            </p>
          </div>
          <div className="flex flex-wrap gap-2 lg:max-w-md lg:justify-end">
            <Button type="button" variant="secondary" disabled>
              AI summary
            </Button>
            <Button type="button" variant="secondary" disabled>
              Extract actions
            </Button>
            <Button type="button" disabled>
              Draft follow-up
            </Button>
          </div>
        </div>
      </header>

      <section className="surface-panel grid gap-6 p-6 sm:p-8 md:grid-cols-2">
        <div>
          <p className={labelClass}>Stage</p>
          <p className="mt-2 text-sm text-foreground">
            {DEAL_STAGE_LABELS[d.stage]}
          </p>
        </div>
        <div>
          <p className={labelClass}>Priority</p>
          <p className="mt-2 text-sm text-foreground">{d.priority}</p>
        </div>
      </section>

      <section className="surface-panel p-6 sm:p-8">
        <h2 className="text-sm font-semibold text-foreground">Add note</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Call notes and transcripts stay on the deal timeline. Nothing is sent
          automatically.
        </p>
        <textarea
          readOnly
          className="input-field input-field--textarea mt-4 cursor-default opacity-90"
          value={d.sampleNote}
        />
        <div className="mt-4">
          <Button type="button" className="min-h-[44px]" disabled>
            Save to timeline
          </Button>
        </div>
      </section>

      <section className="surface-panel border border-accent/40 bg-accent-soft p-6 sm:p-8">
        <h2 className="text-sm font-semibold text-accent">AI output</h2>
        <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-background/60 p-4 text-sm leading-relaxed text-foreground">
          {d.aiSummaryPreview}
        </pre>
      </section>

      <section className="surface-panel border border-support/40 bg-surface p-6 sm:p-8">
        <h2 className="text-sm font-semibold text-foreground">
          Approve tasks from AI
        </h2>
        <p className="mt-2 text-sm text-muted">
          Selected lines become tasks on this deal.
        </p>
        <ul className="mt-4 space-y-3">
          {d.pendingActionTitles.map((title, i) => (
            <li
              key={i}
              className="flex items-start gap-3 text-sm text-foreground"
            >
              <input
                type="checkbox"
                className="mt-1 size-4 rounded border-border text-accent"
                defaultChecked
                disabled
              />
              <span>{title}</span>
            </li>
          ))}
        </ul>
        <Button type="button" className="mt-6 min-h-[44px]" disabled>
          Create selected tasks
        </Button>
      </section>

      <section className="surface-panel p-6 sm:p-8">
        <h2 className="text-sm font-semibold text-foreground">Reminders</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <div>
            <label className={labelClass}>Title</label>
            <input
              className={fieldReadonly}
              disabled
              placeholder="Reminder: confirm kickoff attendees and date"
            />
          </div>
          <div>
            <label className={labelClass}>Due</label>
            <input
              type="datetime-local"
              className={fieldReadonly}
              disabled
            />
          </div>
          <Button type="button" className="min-h-[44px] md:mb-0" disabled>
            Add
          </Button>
        </div>
        <ul className="mt-6 divide-y divide-border">
          {d.reminders.map((r) => (
            <li
              key={r.id}
              className="flex justify-between gap-3 py-3.5 text-sm text-foreground"
            >
              <span>{r.title}</span>
              <span className="shrink-0 text-xs text-muted">
                {new Date(r.due_at).toLocaleString()} · {r.status}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="surface-panel p-6 sm:p-8">
        <h2 className="text-sm font-semibold text-foreground">Files</h2>
        <p className="mt-2 text-sm text-muted">
          Attachments linked to this deal.
        </p>
        <div className="mt-4">
          <input type="file" disabled className="text-sm text-muted" />
        </div>
        <ul className="mt-6 divide-y divide-border">
          {d.files.map((f) => (
            <li key={f.id} className="py-3 text-sm text-foreground">
              {f.file_name}{" "}
              <span className="text-xs text-muted">
                ({f.size_bytes != null ? f.size_bytes.toLocaleString() : "?"}{" "}
                bytes)
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Activity
        </h2>
        <ul className="surface-panel divide-y divide-border">
          {d.activities.map((a) => (
            <li key={a.id} className="list-row-interactive px-4 py-3.5 text-sm sm:px-6">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground">{a.title}</span>
                <span className="shrink-0 text-xs text-muted">
                  {new Date(a.created_at).toLocaleString()}
                </span>
              </div>
              {a.body && (
                <p className="mt-2 whitespace-pre-wrap leading-relaxed text-muted">
                  {a.body}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
