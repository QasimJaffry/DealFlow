"use client";

import {
  DEAL_STAGE_LABELS,
  DEAL_STAGES,
  PRIORITIES,
  type DealStage,
} from "@dealflow/shared";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FixtureDealDetail } from "@/components/fixture-deal-detail";
import { Button } from "@/components/ui/button";
import { demoDealDetailForId } from "@/lib/demo-fixtures";
import {
  getSupabaseBrowser,
  isOfflineDemoClient,
} from "@/lib/supabase/client";

type DealRow = {
  id: string;
  title: string;
  stage: DealStage;
  priority: string;
  workspace_id: string;
  client_id: string | null;
  last_activity_at: string | null;
};

type ActivityRow = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  created_at: string;
};

type ReminderRow = {
  id: string;
  title: string;
  due_at: string;
  status: string;
};

type FileRow = {
  id: string;
  file_name: string;
  storage_path: string;
  created_at: string;
  size_bytes: number | null;
};

type ExtractedAction = { title: string; dueHint?: string };

function DealDetailSupabase({ id }: { id: string }) {
  const router = useRouter();
  const supabase = getSupabaseBrowser();

  const [deal, setDeal] = useState<DealRow | null>(null);
  const [clientName, setClientName] = useState<string | null>(null);
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [reminders, setReminders] = useState<ReminderRow[]>([]);
  const [files, setFiles] = useState<FileRow[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [aiPanel, setAiPanel] = useState<string | null>(null);
  const [pendingActions, setPendingActions] = useState<ExtractedAction[] | null>(
    null,
  );
  const [selectedActionIdx, setSelectedActionIdx] = useState<Set<number>>(
    () => new Set(),
  );

  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderDue, setReminderDue] = useState("");
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase || !id) return;
    setLoading(true);
    const { data: d, error } = await supabase
      .from("deals")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error || !d) {
      setDeal(null);
      setLoading(false);
      return;
    }
    setDeal(d as DealRow);
    if (d.client_id) {
      const { data: c } = await supabase
        .from("clients")
        .select("name")
        .eq("id", d.client_id)
        .maybeSingle();
      setClientName(c?.name ?? null);
    } else {
      setClientName(null);
    }
    const { data: acts } = await supabase
      .from("activities")
      .select("id, type, title, body, created_at")
      .eq("deal_id", id)
      .order("created_at", { ascending: false });
    setActivities((acts ?? []) as ActivityRow[]);

    const { data: rem } = await supabase
      .from("reminders")
      .select("id, title, due_at, status")
      .eq("deal_id", id)
      .order("due_at", { ascending: true });
    setReminders((rem ?? []) as ReminderRow[]);

    const { data: fil } = await supabase
      .from("files")
      .select("id, file_name, storage_path, created_at, size_bytes")
      .eq("deal_id", id)
      .order("created_at", { ascending: false });
    setFiles((fil ?? []) as FileRow[]);

    setLoading(false);
  }, [id, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addNote() {
    if (!supabase || !deal || !note.trim()) return;
    setBusy("note");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("activities").insert({
      workspace_id: deal.workspace_id,
      deal_id: deal.id,
      actor_id: user.id,
      type: "note",
      title: "Note",
      body: note.trim(),
    });
    await supabase
      .from("deals")
      .update({ last_activity_at: new Date().toISOString() })
      .eq("id", deal.id);
    setNote("");
    setBusy(null);
    await load();
  }

  async function updateStage(stage: DealStage) {
    if (!supabase || !deal) return;
    setBusy("stage");
    await supabase
      .from("deals")
      .update({ stage, updated_at: new Date().toISOString() })
      .eq("id", deal.id);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        actor_id: user.id,
        type: "status_change",
        title: "Stage updated",
        body: `Stage → ${DEAL_STAGE_LABELS[stage]}`,
        metadata: { stage },
      });
    }
    setBusy(null);
    await load();
  }

  async function updatePriority(priority: string) {
    if (!supabase || !deal) return;
    setBusy("priority");
    await supabase
      .from("deals")
      .update({ priority, updated_at: new Date().toISOString() })
      .eq("id", deal.id);
    setBusy(null);
    await load();
  }

  async function addReminder() {
    if (!supabase || !deal || !reminderTitle.trim() || !reminderDue) return;
    setBusy("reminder");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("reminders").insert({
      workspace_id: deal.workspace_id,
      deal_id: deal.id,
      user_id: user.id,
      title: reminderTitle.trim(),
      due_at: new Date(reminderDue).toISOString(),
      status: "pending",
      channel: "in_app",
    });
    await supabase.from("activities").insert({
      workspace_id: deal.workspace_id,
      deal_id: deal.id,
      actor_id: user.id,
      type: "reminder_set",
      title: "Reminder set",
      body: reminderTitle.trim(),
    });
    setReminderTitle("");
    setReminderDue("");
    setBusy(null);
    await load();
  }

  async function uploadFile(f: File | null) {
    if (!supabase || !deal || !f) return;
    setBusy("file");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const path = `${deal.workspace_id}/${deal.id}/${Date.now()}-${f.name.replace(/[^\w.-]+/g, "_")}`;
    const { error: upErr } = await supabase.storage
      .from("dealflow-files")
      .upload(path, f, { upsert: false });
    if (upErr) {
      setUploadMsg(`Upload failed: ${upErr.message}. Please try again.`);
      setBusy(null);
      return;
    }
    setUploadMsg(null);
    await supabase.from("files").insert({
      workspace_id: deal.workspace_id,
      deal_id: deal.id,
      uploaded_by: user.id,
      file_name: f.name,
      mime_type: f.type || null,
      storage_path: path,
      size_bytes: f.size,
    });
    await supabase.from("activities").insert({
      workspace_id: deal.workspace_id,
      deal_id: deal.id,
      actor_id: user.id,
      type: "file_upload",
      title: "File uploaded",
      body: f.name,
      metadata: { path },
    });
    setBusy(null);
    await load();
  }

  async function createTasksFromActions() {
    if (!supabase || !deal || !pendingActions?.length) return;
    setBusy("tasks");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const toCreate = pendingActions.filter((_, i) => selectedActionIdx.has(i));
    for (const a of toCreate) {
      await supabase.from("tasks").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        created_by: user.id,
        assignee_id: user.id,
        title: a.title.slice(0, 500),
        description: a.dueHint ? `Hint: ${a.dueHint}` : null,
        status: "todo",
        priority: "medium",
      });
    }
    if (toCreate.length) {
      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        actor_id: user.id,
        type: "task_created",
        title: "Tasks from AI",
        body: `Created ${toCreate.length} task(s) from extracted actions.`,
      });
    }
    setPendingActions(null);
    setSelectedActionIdx(new Set());
    setBusy(null);
    await load();
  }

  async function runAi(kind: "summary" | "actions" | "follow-up") {
    if (!supabase || !deal || !note.trim()) {
      setAiPanel("Add note text first.");
      return;
    }
    setBusy(kind);
    setAiPanel(null);
    if (kind !== "actions") setPendingActions(null);
    const payload = {
      rawText: note.trim(),
      dealTitle: deal.title,
      clientName: clientName ?? undefined,
      stage: DEAL_STAGE_LABELS[deal.stage],
    };
    try {
      const path =
        kind === "summary"
          ? "/api/ai/summary"
          : kind === "actions"
            ? "/api/ai/actions"
            : "/api/ai/follow-up";
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          kind === "follow-up"
            ? { rawText: note.trim(), tone: "professional" as const }
            : kind === "actions"
              ? { rawText: note.trim(), context: deal.title }
              : payload,
        ),
      });
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(json.error ?? "AI request failed"));

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      let textOut = "";
      if (kind === "summary") {
        textOut = `${json.concise as string}\n\n${json.detailed as string}`;
      } else if (kind === "actions") {
        textOut = JSON.stringify(json, null, 2);
        const actions = json.actions as ExtractedAction[] | undefined;
        if (actions?.length) {
          setPendingActions(actions);
          setSelectedActionIdx(new Set(actions.map((_, i) => i)));
        }
      } else {
        textOut = json.draft as string;
      }

      const kindKey =
        kind === "follow-up"
          ? "follow_up"
          : kind === "actions"
            ? "actions"
            : "summary";

      await supabase.from("ai_generations").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        kind: kindKey,
        // The route says which engine wrote this, so sample output is saved as "mock".
        provider: res.headers.get("X-AI-Source") ?? "openrouter",
        model: null,
        input_snapshot: payload as Record<string, unknown>,
        output_text: textOut,
        output_json: kind === "actions" ? json : null,
        status: "completed",
      });

      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        actor_id: user.id,
        type: "ai_summary",
        title:
          kind === "summary"
            ? "AI summary"
            : kind === "actions"
              ? "AI action extraction"
              : "AI follow-up draft",
        body: textOut.slice(0, 20000),
        metadata: { kind },
      });

      setAiPanel(textOut);
    } catch (e) {
      setAiPanel(
        e instanceof Error ? e.message : "Something went wrong. Your note was not changed.",
      );
    } finally {
      setBusy(null);
    }
  }

  if (!supabase) {
    return (
      <p className="text-muted leading-relaxed">We couldn&apos;t load this deal.</p>
    );
  }

  if (loading) {
    return (
      <p className="animate-pulse text-muted" aria-busy="true">
        Loading deal…
      </p>
    );
  }

  if (!deal) {
    return (
      <div className="surface-panel space-y-6 p-8">
        <p className="text-danger">Deal not found or inaccessible.</p>
        <Link
          href="/deals"
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-support hover:underline"
        >
          ← Back to deals
        </Link>
      </div>
    );
  }

  const fieldClass = "input-field";
  const labelClass = "text-xs font-semibold uppercase tracking-wide text-muted";

  return (
    <div className="space-y-10 lg:space-y-12">
      <header className="border-b border-border/50 pb-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          <div className="relative min-w-0 space-y-3 pl-5 sm:pl-7">
            <span
              className="pointer-events-none absolute bottom-0 left-0 top-0 w-1 rounded-sm bg-accent"
              aria-hidden
            />
            <button
              type="button"
              onClick={() => router.push("/deals")}
              className="text-xs font-semibold uppercase tracking-[0.18em] text-support hover:underline"
            >
              ← All deals
            </button>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-foreground sm:text-[2.35rem] sm:leading-[1.12]">
              {deal.title}
            </h1>
            <p className="text-base leading-relaxed text-muted">
              {clientName ? `${clientName} · ` : ""}
              Stage {DEAL_STAGE_LABELS[deal.stage]} · {deal.priority} priority
            </p>
          </div>
          <div className="flex flex-wrap gap-2 lg:max-w-md lg:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={!!busy}
            onClick={() => runAi("summary")}
          >
            AI summary
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!!busy}
            onClick={() => runAi("actions")}
          >
            Extract actions
          </Button>
          <Button
            type="button"
            disabled={!!busy}
            onClick={() => runAi("follow-up")}
          >
            Draft follow-up
          </Button>
          </div>
        </div>
      </header>

      <section className="surface-panel grid gap-6 p-6 sm:p-8 md:grid-cols-2">
        <div>
          <label className={labelClass}>Stage</label>
          <select
            className={fieldClass}
            value={deal.stage}
            disabled={!!busy}
            onChange={(e) => void updateStage(e.target.value as DealStage)}
          >
            {DEAL_STAGES.map((s) => (
              <option key={s} value={s}>
                {DEAL_STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>Priority</label>
          <select
            className={fieldClass}
            value={deal.priority}
            disabled={!!busy}
            onChange={(e) => void updatePriority(e.target.value)}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="surface-panel p-6 sm:p-8">
        <h2 className="text-sm font-semibold text-foreground">Add note</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Type a call note or paste a transcript. AI uses this text — it does
          not auto-send anything.
        </p>
        <textarea
          className="input-field input-field--textarea mt-4"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Stakeholder call recap: premium package approved, legal redlines pending..."
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            className="min-h-[44px]"
            onClick={() => void addNote()}
            disabled={!!busy || !note.trim()}
          >
            Save to timeline
          </Button>
          {busy && (
            <span className="text-xs text-muted">Working…</span>
          )}
        </div>
      </section>

      {aiPanel && (
        <section className="surface-panel border border-accent/40 bg-accent-soft p-6 sm:p-8">
          <h2 className="text-sm font-semibold text-accent">AI output</h2>
          <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-background/60 p-4 text-sm leading-relaxed text-foreground">
            {aiPanel}
          </pre>
        </section>
      )}

      {pendingActions && pendingActions.length > 0 && (
        <section className="surface-panel border border-support/40 bg-surface p-6 sm:p-8">
          <h2 className="text-sm font-semibold text-foreground">
            Approve tasks from AI
          </h2>
          <p className="mt-2 text-sm text-muted">
            Select lines to create as tasks on this deal.
          </p>
          <ul className="mt-4 space-y-3">
            {pendingActions.map((a, i) => (
              <li key={`${a.title}-${i}`} className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 size-4 rounded border-border text-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                  checked={selectedActionIdx.has(i)}
                  onChange={() => {
                    setSelectedActionIdx((prev) => {
                      const n = new Set(prev);
                      if (n.has(i)) n.delete(i);
                      else n.add(i);
                      return n;
                    });
                  }}
                />
                <span className="text-sm text-foreground">{a.title}</span>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            className="mt-6 min-h-[44px]"
            disabled={!!busy || selectedActionIdx.size === 0}
            onClick={() => void createTasksFromActions()}
          >
            Create selected tasks
          </Button>
        </section>
      )}

      <section className="surface-panel p-6 sm:p-8">
        <h2 className="text-sm font-semibold text-foreground">Reminders</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <div>
            <label className={labelClass}>Title</label>
            <input
              className={fieldClass}
              value={reminderTitle}
              onChange={(e) => setReminderTitle(e.target.value)}
              placeholder="Follow up on legal review and signature timeline"
            />
          </div>
          <div>
            <label className={labelClass}>Due</label>
            <input
              type="datetime-local"
              className={fieldClass}
              value={reminderDue}
              onChange={(e) => setReminderDue(e.target.value)}
            />
          </div>
          <Button
            type="button"
            className="min-h-[44px] md:mb-0"
            disabled={!!busy || !reminderTitle.trim() || !reminderDue}
            onClick={() => void addReminder()}
          >
            Add
          </Button>
        </div>
        <ul className="mt-6 divide-y divide-border">
          {reminders.length === 0 && (
            <li className="py-4 text-sm text-muted">No reminders yet.</li>
          )}
          {reminders.map((r) => (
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
          Files are stored privately and shown only to your workspace.
        </p>
        {uploadMsg && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {uploadMsg}
          </p>
        )}
        <input
          type="file"
          className="mt-4 text-sm text-muted file:mr-4 file:rounded-lg file:border-0 file:bg-accent-soft file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-accent"
          disabled={!!busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            void uploadFile(f ?? null);
          }}
        />
        <ul className="mt-6 divide-y divide-border">
          {files.length === 0 && (
            <li className="py-4 text-sm text-muted">No files yet.</li>
          )}
          {files.map((f) => (
            <li key={f.id} className="py-3 text-sm text-foreground">
              {f.file_name}{" "}
              <span className="text-xs text-muted">
                ({f.size_bytes != null ? f.size_bytes.toLocaleString() : "?"} bytes)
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
          {activities.length === 0 && (
            <li className="px-4 py-10 text-center text-sm text-muted sm:px-6">
              No activity yet. Add a note above.
            </li>
          )}
          {activities.map((a) => (
            <li key={a.id} className="list-row-interactive px-4 py-3.5 text-sm sm:px-6">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground">{a.title}</span>
                <span className="shrink-0 text-xs text-muted">
                  {new Date(a.created_at).toLocaleString()}
                </span>
              </div>
              {a.body && (
                <p className="mt-2 whitespace-pre-wrap text-muted leading-relaxed">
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

export default function DealDetailPage() {
  const params = useParams();
  const id = String(params.id ?? "");

  if (isOfflineDemoClient()) {
    if (demoDealDetailForId(id)) {
      return <FixtureDealDetail dealId={id} />;
    }
    return (
      <div className="space-y-4">
        <p className="text-muted">We couldn&apos;t find that deal.</p>
        <Link href="/deals" className="text-sm text-support hover:underline">
          ← All deals
        </Link>
      </div>
    );
  }

  return <DealDetailSupabase id={id} />;
}
