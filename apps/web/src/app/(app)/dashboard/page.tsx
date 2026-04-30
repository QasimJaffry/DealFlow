import Link from "next/link";
import { TrendingUp, AlertCircle, ListTodo, Sparkles } from "lucide-react";
import {
  demoAiDraftsThisWeek,
  demoActiveDealsCount,
  demoOpenTasksCount,
  demoOverdueTasksCount,
  demoRecentActivity,
} from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabaseServer } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/ui/stat-card";

export default async function DashboardPage() {
  if (isOfflineDemo()) {
    const activeDeals = demoActiveDealsCount();
    const overdueTasks = demoOverdueTasksCount();
    const openTasks = demoOpenTasksCount();
    const aiDrafts = demoAiDraftsThisWeek();
    const recent = demoRecentActivity;
    return (
      <div className="page-stack">
        <PageHeader
          title="Dashboard"
          description="Pipeline health and what changed recently across your workspace."
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Active deals" value={activeDeals} icon={TrendingUp} />
          <StatCard
            label="Overdue tasks"
            value={overdueTasks}
            icon={AlertCircle}
            danger={overdueTasks > 0}
          />
          <StatCard label="Open tasks" value={openTasks} icon={ListTodo} />
          <StatCard label="AI drafts (week)" value={aiDrafts} icon={Sparkles} accent />
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <section className="section-stack">
            <div className="panel-header">
              <h2 className="text-sm font-semibold text-foreground">Recent activity</h2>
              <span className="text-xs text-muted">{recent.length} items</span>
            </div>
            <ul className="surface-panel divide-y divide-border">
              {recent.map((r) => (
                <li
                  key={`${r.title}-${r.created_at}`}
                  className="list-row-interactive flex items-center justify-between gap-4 px-4 py-3.5 text-sm sm:px-6"
                >
                  <span className="text-foreground">{r.title || r.type}</span>
                  <span className="shrink-0 text-xs text-muted">
                    {new Date(r.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <aside className="surface-panel p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Jump to</p>
            <div className="mt-3 flex flex-col gap-2 text-sm">
              <Link href="/deals" className="link-chip w-fit">Deals →</Link>
              <Link href="/clients" className="link-chip w-fit">Clients →</Link>
              <Link href="/tasks" className="link-chip w-fit">Tasks →</Link>
              <Link href="/ai" className="link-chip w-fit">AI →</Link>
            </div>
          </aside>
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
    .select("workspace_id, full_name")
    .eq("id", user.id)
    .maybeSingle();

  const wsId = profile?.workspace_id as string | null;

  let activeDeals = 0;
  let overdueTasks = 0;
  let openTasks = 0;
  let aiDraftsWeek = 0;
  let recent: { title: string; created_at: string; type: string }[] = [];

  if (wsId) {
    const { count } = await supabase
      .from("deals")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", wsId)
      .eq("status", "open")
      .not("stage", "eq", "won")
      .not("stage", "eq", "lost");
    activeDeals = count ?? 0;

    const { count: oc } = await supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", wsId)
      .lt("due_at", new Date().toISOString())
      .neq("status", "done")
      .neq("status", "cancelled");
    overdueTasks = oc ?? 0;

    const { count: openC } = await supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", wsId)
      .in("status", ["todo", "in_progress"]);
    openTasks = openC ?? 0;

    const weekStart = new Date();
    const dow = weekStart.getDay();
    weekStart.setDate(weekStart.getDate() + (dow === 0 ? -6 : 1 - dow));
    weekStart.setHours(0, 0, 0, 0);

    const { count: aiC } = await supabase
      .from("ai_generations")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", wsId)
      .eq("status", "completed")
      .gte("created_at", weekStart.toISOString());
    aiDraftsWeek = aiC ?? 0;

    const { data: acts } = await supabase
      .from("activities")
      .select("title, type, created_at")
      .eq("workspace_id", wsId)
      .order("created_at", { ascending: false })
      .limit(5);
    recent = acts ?? [];
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Dashboard"
        description={`Hello${profile?.full_name ? `, ${profile.full_name}` : ""}. Here is your pipeline health.`}
      />

      {!wsId && (
        <div className="surface-panel p-6">
          <p className="text-foreground">Create a workspace to unlock deals.</p>
          <Link href="/onboarding" className="mt-4 inline-block">
            <Button>Finish onboarding</Button>
          </Link>
        </div>
      )}

      {wsId && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Active deals" value={activeDeals} icon={TrendingUp} />
          <StatCard
            label="Overdue tasks"
            value={overdueTasks}
            icon={AlertCircle}
            danger={overdueTasks > 0}
          />
          <StatCard label="Open tasks" value={openTasks} icon={ListTodo} />
          <StatCard label="AI drafts (week)" value={aiDraftsWeek} icon={Sparkles} accent />
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="section-stack">
          <div className="panel-header">
            <h2 className="text-sm font-semibold text-foreground">Recent activity</h2>
            <span className="text-xs text-muted">{wsId ? `${recent.length} items` : "Workspace required"}</span>
          </div>
          <ul className="surface-panel divide-y divide-border">
            {!wsId && (
              <li className="px-4 py-4 text-sm text-muted">No workspace yet.</li>
            )}
            {wsId && recent.length === 0 && (
              <li className="px-4 py-4 text-sm text-muted">
                No activity yet. Add a note on a deal to populate your timeline.
              </li>
            )}
            {recent.map((r) => (
              <li
                key={`${r.title}-${r.created_at}`}
                className="list-row-interactive flex items-center justify-between gap-4 px-4 py-3.5 text-sm sm:px-6"
              >
                <span className="text-foreground">{r.title || r.type}</span>
                <span className="shrink-0 text-xs text-muted">
                  {new Date(r.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </section>
        {wsId && (
          <aside className="surface-panel p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Jump to</p>
            <div className="mt-3 flex flex-col gap-2 text-sm">
              <Link href="/deals" className="link-chip w-fit">Deals →</Link>
              <Link href="/clients" className="link-chip w-fit">Clients →</Link>
              <Link href="/tasks" className="link-chip w-fit">Tasks →</Link>
              <Link href="/ai" className="link-chip w-fit">AI →</Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
