import { revalidatePath } from "next/cache";
import { demoDealTitle, demoTasks } from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabaseServer } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

const statusOrder = ["todo", "in_progress", "done", "cancelled"] as const;
const statusTitle: Record<string, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
  cancelled: "Cancelled",
};

function StatusBadge({ status }: { status: string }) {
  const base =
    "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide";
  const styles: Record<string, string> = {
    done: "bg-success/10 text-success",
    in_progress: "bg-support/10 text-support",
    cancelled: "bg-muted/15 text-muted",
    todo: "bg-foreground/[0.07] text-foreground/50",
  };
  return (
    <span className={`${base} ${styles[status] ?? styles.todo}`}>
      {status.replace("_", " ")}
    </span>
  );
}

function DueDate({ iso, status }: { iso: string; status: string }) {
  const overdue =
    new Date(iso) < new Date() &&
    status !== "done" &&
    status !== "cancelled";
  return (
    <span className={overdue ? "text-danger" : "text-muted"}>
      Due {new Date(iso).toLocaleDateString()}
    </span>
  );
}

async function createTask(formData: FormData) {
  "use server";
  const supabase = await getSupabaseServer();
  if (!supabase) return;
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  const ws = profile?.workspace_id as string | undefined;
  if (!ws) return;
  const due = String(formData.get("due_at") ?? "");
  await supabase.from("tasks").insert({
    workspace_id: ws,
    deal_id: null,
    created_by: user.id,
    assignee_id: user.id,
    title,
    status: "todo",
    priority: "medium",
    due_at: due ? new Date(due).toISOString() : null,
  });
  revalidatePath("/tasks");
}

export default async function TasksPage() {
  if (isOfflineDemo()) {
    const tasks = demoTasks;
    const completion = tasks.length
      ? Math.round((tasks.filter((task) => task.status === "done").length / tasks.length) * 100)
      : 0;
    return (
      <div className="page-stack">
        <PageHeader
          title="Tasks"
          description="Work items across deals — due dates and status at a glance."
        />
        <section className="surface-panel p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">Progress</p>
            <span className="text-xs font-semibold text-muted">{completion}% complete</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${completion}%` }} />
          </div>
        </section>

        <div className="grid gap-4 xl:grid-cols-2">
          {statusOrder.map((group) => {
            const grouped = tasks.filter((task) => task.status === group);
            return (
              <section key={group} className="surface-panel overflow-hidden">
                <div className="panel-header">
                  <h2 className="text-sm font-semibold text-foreground">{statusTitle[group]}</h2>
                  <span className="text-xs text-muted">{grouped.length}</span>
                </div>
                <ul>
                  {grouped.length === 0 && (
                    <li className="px-4 py-4 text-sm text-muted">No tasks in this section.</li>
                  )}
                  {grouped.map((t) => {
                    const dealLabel = demoDealTitle(t.deal_id);
                    return (
                      <li
                        key={t.id}
                        className="list-row-interactive flex flex-col gap-2 border-b border-border px-4 py-3.5 text-sm last:border-b-0 sm:px-5 md:flex-row md:items-center md:justify-between"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-foreground">{t.title}</span>
                          {dealLabel && (
                            <p className="mt-0.5 text-xs text-muted">Deal · {dealLabel}</p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <StatusBadge status={t.status} />
                          {t.due_at && <DueDate iso={t.due_at} status={t.status} />}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  const ws = profile?.workspace_id as string | undefined;

  type TaskRow = {
    id: string;
    title: string;
    status: string;
    priority: string;
    due_at: string | null;
  };

  const { data: tasks } = ws
    ? await supabase
        .from("tasks")
        .select("id, title, status, priority, due_at")
        .eq("workspace_id", ws)
        .order("due_at", { ascending: true, nullsFirst: false })
    : { data: [] as TaskRow[] };
  const completion = (tasks ?? []).length
    ? Math.round((((tasks ?? []).filter((task: TaskRow) => task.status === "done").length) / (tasks ?? []).length) * 100)
    : 0;

  return (
    <div className="page-stack">
      <PageHeader
        title="Tasks"
        description="Work items across deals — approve AI suggestions here later."
      />

      {!ws && (
        <p className="surface-panel p-4 text-sm text-muted">
          Create a workspace to track tasks.
        </p>
      )}

      {ws && (
        <form
          action={createTask}
          className="surface-panel flex flex-col gap-4 p-6 md:flex-row md:items-end"
        >
          <div className="flex-1">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Title
            </label>
            <input
              name="title"
              required
              className="input-field"
              placeholder="Send revised proposal"
            />
          </div>
          <div className="w-full md:w-48">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Due
            </label>
            <input name="due_at" type="datetime-local" className="input-field" />
          </div>
          <Button type="submit" className="min-h-[44px] shrink-0">
            Add task
          </Button>
        </form>
      )}

      {ws && (
        <section className="surface-panel p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">Progress</p>
            <span className="text-xs font-semibold text-muted">{completion}% complete</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${completion}%` }} />
          </div>
        </section>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {statusOrder.map((group) => {
          const grouped = (tasks ?? []).filter((task: TaskRow) => task.status === group);
          return (
            <section key={group} className="surface-panel overflow-hidden">
              <div className="panel-header">
                <h2 className="text-sm font-semibold text-foreground">{statusTitle[group]}</h2>
                <span className="text-xs text-muted">{grouped.length}</span>
              </div>
              <ul>
                {grouped.length === 0 && (
                  <li className="px-4 py-4 text-sm text-muted">No tasks in this section.</li>
                )}
                {grouped.map((t: TaskRow) => (
                  <li
                    key={t.id}
                    className="list-row-interactive flex flex-col gap-2 border-b border-border px-4 py-3.5 text-sm last:border-b-0 sm:px-5 md:flex-row md:items-center md:justify-between"
                  >
                    <span className="font-medium text-foreground">{t.title}</span>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <StatusBadge status={t.status} />
                      {t.due_at && <DueDate iso={t.due_at} status={t.status} />}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
