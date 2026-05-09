"use client";

import { useMemo, useState } from "react";
import { demoDealTitle, demoTasks } from "@/lib/demo-fixtures";
import { Button } from "@/components/ui/button";

type Task = {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_at: string | null;
  deal_id: string | null;
};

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
  return <span className={`${base} ${styles[status] ?? styles.todo}`}>{status.replace("_", " ")}</span>;
}

export function OfflineTasksManager() {
  const [tasks, setTasks] = useState<Task[]>(demoTasks);
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");

  const completion = useMemo(
    () =>
      tasks.length
        ? Math.round((tasks.filter((task) => task.status === "done").length / tasks.length) * 100)
        : 0,
    [tasks],
  );

  function addTask() {
    if (!title.trim()) return;
    const due = dueAt.trim() ? new Date(dueAt).toISOString() : null;
    setTasks((prev) => [
      {
        id: `offline-task-${crypto.randomUUID()}`,
        title: title.trim(),
        status: "todo",
        priority: "medium",
        due_at: due,
        deal_id: null,
      },
      ...prev,
    ]);
    setTitle("");
    setDueAt("");
  }

  return (
    <>
      <section className="surface-panel flex flex-col gap-4 p-6 md:flex-row md:items-end">
        <div className="flex-1">
          <label className="text-xs font-semibold uppercase tracking-wide text-muted">
            Title
          </label>
          <input
            className="input-field"
            placeholder="Prepare stakeholder QBR recap"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="w-full md:w-48">
          <label className="text-xs font-semibold uppercase tracking-wide text-muted">
            Due
          </label>
          <input
            type="datetime-local"
            className="input-field"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
          />
        </div>
        <Button type="button" className="min-h-[44px] shrink-0" onClick={addTask}>
          Add task
        </Button>
      </section>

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
                {grouped.map((t) => (
                  <li
                    key={t.id}
                    className="list-row-interactive flex flex-col gap-2 border-b border-border px-4 py-3.5 text-sm last:border-b-0 sm:px-5 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-foreground">{t.title}</span>
                      {t.deal_id && (
                        <p className="mt-0.5 text-xs text-muted">Deal · {demoDealTitle(t.deal_id)}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <StatusBadge status={t.status} />
                      {t.due_at && (
                        <span className="text-muted">
                          Due {new Date(t.due_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
