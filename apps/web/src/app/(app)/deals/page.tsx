import Link from "next/link";
import { DEAL_STAGE_LABELS, type DealStage } from "@dealflow/shared";
import { revalidatePath } from "next/cache";
import { demoClientName, demoDeals } from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabaseServer } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

const stageHeaderClass: Record<DealStage, string> = {
  lead: "kanban-col-lead",
  contacted: "kanban-col-contacted",
  proposal_sent: "kanban-col-proposal",
  negotiation: "kanban-col-negotiation",
  won: "kanban-col-won",
  lost: "kanban-col-lost",
};

function PriorityDot({ priority }: { priority: string }) {
  const color =
    priority === "high"
      ? "bg-danger/60"
      : priority === "medium"
        ? "bg-warning/60"
        : "bg-muted/35";
  return <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${color}`} />;
}

async function createDeal(formData: FormData) {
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
  const clientId = String(formData.get("client_id") ?? "");
  await supabase.from("deals").insert({
    workspace_id: ws,
    client_id: clientId || null,
    owner_id: user.id,
    title,
    stage: "lead",
    status: "open",
    priority: "medium",
    last_activity_at: new Date().toISOString(),
  });
  revalidatePath("/deals");
}

export default async function DealsPage() {
  if (isOfflineDemo()) {
    const deals = demoDeals;
    const byStage = (stage: DealStage) =>
      deals.filter((d) => d.stage === stage);
    return (
      <div className="page-stack">
        <PageHeader
          title="Deals"
          description="Kanban by stage — open a card for detail, notes, and AI tools."
        />
        <div className="-mx-1 overflow-x-auto pb-2 pt-1">
          <div className="flex min-w-[720px] gap-4 px-1">
            {(Object.keys(DEAL_STAGE_LABELS) as DealStage[]).map((stage) => {
              const stageDeals = byStage(stage);
              return (
                <div
                  key={stage}
                  className="surface-panel flex w-56 shrink-0 flex-col"
                >
                  <div className={`border-b px-3 py-3 ${stageHeaderClass[stage]}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                        {DEAL_STAGE_LABELS[stage]}
                      </p>
                      {stageDeals.length > 0 && (
                        <span className="rounded-full bg-muted/12 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted">
                          {stageDeals.length}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 p-2.5">
                    {stageDeals.map((d) => {
                      const clientLabel = demoClientName(d.client_id);
                      return (
                        <Link
                          key={d.id}
                          href={`/deals/${d.id}`}
                          className="surface-panel block p-3 text-sm transition-all hover:border-accent/50 hover:shadow-sm"
                        >
                          <p className="font-medium text-foreground">{d.title}</p>
                          {clientLabel && (
                            <p className="mt-0.5 text-xs text-muted">{clientLabel}</p>
                          )}
                          <div className="mt-2 flex items-center gap-1.5">
                            <PriorityDot priority={d.priority} />
                            <span className="text-xs text-muted">{d.priority}</span>
                          </div>
                        </Link>
                      );
                    })}
                    {stageDeals.length === 0 && (
                      <p className="px-1 py-4 text-center text-xs text-muted/60">
                        Empty
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <section className="section-stack">
          <div className="panel-header">
            <h2 className="text-sm font-semibold text-foreground">List view</h2>
            <span className="text-xs text-muted">{deals.length} items</span>
          </div>
          <ul className="surface-panel divide-y divide-border">
            {deals.map((d) => {
              const clientLabel = demoClientName(d.client_id);
              return (
                <li key={d.id}>
                  <Link
                    href={`/deals/${d.id}`}
                    className="list-row-interactive flex w-full items-center justify-between gap-4 px-4 py-3.5 text-sm sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-foreground">{d.title}</span>
                      {clientLabel && (
                        <p className="mt-0.5 text-xs text-muted">{clientLabel}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <PriorityDot priority={d.priority} />
                      <span className="text-xs text-muted">
                        {DEAL_STAGE_LABELS[d.stage]}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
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

  type ClientOption = { id: string; name: string };

  const { data: clients } = ws
    ? await supabase.from("clients").select("id, name").eq("workspace_id", ws)
    : { data: [] as ClientOption[] };

  type DealRow = {
    id: string;
    title: string;
    stage: DealStage;
    priority: string;
    client_id: string | null;
    last_activity_at: string | null;
  };

  const { data: deals } = ws
    ? await supabase
        .from("deals")
        .select("id, title, stage, priority, client_id, last_activity_at")
        .eq("workspace_id", ws)
        .order("updated_at", { ascending: false })
    : { data: [] as DealRow[] };

  const byStage = (stage: DealStage) =>
    (deals ?? []).filter((d: DealRow) => d.stage === stage);

  return (
    <div className="page-stack">
      <PageHeader
        title="Deals"
        description="Kanban by stage — click a card for detail and AI tools."
      />

      {!ws && (
        <p className="surface-panel p-4 text-sm text-muted">
          Create a workspace in onboarding to add deals.
        </p>
      )}

      {ws && (
        <form
          action={createDeal}
          className="surface-panel flex flex-col gap-4 p-6 md:flex-row md:items-end"
        >
          <div className="flex-1">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Deal title
            </label>
            <input
              name="title"
              required
              className="input-field"
              placeholder="Website redesign"
            />
          </div>
          <div className="w-full md:w-56">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Client
            </label>
            <select name="client_id" className="input-field">
              <option value="">Optional</option>
              {(clients ?? []).map((c: ClientOption) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" className="min-h-[44px] shrink-0">
            Create deal
          </Button>
        </form>
      )}

      <div className="-mx-1 overflow-x-auto pb-2 pt-1">
        <div className="flex min-w-[720px] gap-4 px-1">
          {(Object.keys(DEAL_STAGE_LABELS) as DealStage[]).map((stage) => {
            const stageDeals = byStage(stage);
            return (
              <div
                key={stage}
                className="surface-panel flex w-56 shrink-0 flex-col"
              >
                <div className={`border-b px-3 py-3 ${stageHeaderClass[stage]}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                      {DEAL_STAGE_LABELS[stage]}
                    </p>
                    {stageDeals.length > 0 && (
                      <span className="rounded-full bg-muted/12 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted">
                        {stageDeals.length}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-2 p-2.5">
                  {stageDeals.map((d: DealRow) => (
                    <Link
                      key={d.id}
                      href={`/deals/${d.id}`}
                      className="surface-panel block p-3 text-sm transition-all hover:border-accent/50 hover:shadow-sm"
                    >
                      <p className="font-medium text-foreground">{d.title}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <PriorityDot priority={d.priority} />
                        <span className="text-xs text-muted">{d.priority}</span>
                      </div>
                    </Link>
                  ))}
                  {stageDeals.length === 0 && (
                    <p className="px-1 py-4 text-center text-xs text-muted/60">
                      Empty
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <section className="section-stack">
        <div className="panel-header">
          <h2 className="text-sm font-semibold text-foreground">List view</h2>
          <span className="text-xs text-muted">{(deals ?? []).length} items</span>
        </div>
        <ul className="surface-panel divide-y divide-border">
          {(deals ?? []).length === 0 && ws && (
            <li className="px-4 py-8 text-center text-sm text-muted">No deals yet.</li>
          )}
          {(deals ?? []).map((d: DealRow) => (
            <li key={d.id}>
              <Link
                href={`/deals/${d.id}`}
                className="list-row-interactive flex w-full items-center justify-between gap-4 px-4 py-3.5 text-sm sm:px-5"
              >
                <span className="font-medium text-foreground">{d.title}</span>
                <div className="flex shrink-0 items-center gap-2">
                  <PriorityDot priority={d.priority} />
                  <span className="text-xs text-muted">
                    {DEAL_STAGE_LABELS[d.stage]}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
