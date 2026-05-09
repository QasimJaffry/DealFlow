"use client";

import Link from "next/link";
import { DEAL_STAGE_LABELS, type DealStage } from "@dealflow/shared";
import { useMemo, useState } from "react";
import { demoClientName, demoDeals } from "@/lib/demo-fixtures";
import { Button } from "@/components/ui/button";

type Deal = {
  id: string;
  title: string;
  stage: DealStage;
  priority: string;
  client_id: string | null;
};

function PriorityDot({ priority }: { priority: string }) {
  const color =
    priority === "high" || priority === "urgent"
      ? "bg-danger/60"
      : priority === "medium"
        ? "bg-warning/60"
        : "bg-muted/35";
  return <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${color}`} />;
}

export function OfflineDealsManager() {
  const [deals, setDeals] = useState<Deal[]>(demoDeals);
  const [title, setTitle] = useState("");

  const stageKeys = useMemo(() => Object.keys(DEAL_STAGE_LABELS) as DealStage[], []);
  const byStage = (stage: DealStage) => deals.filter((d) => d.stage === stage);

  function addDeal() {
    if (!title.trim()) return;
    setDeals((prev) => [
      {
        id: `offline-deal-${crypto.randomUUID()}`,
        title: title.trim(),
        stage: "lead",
        priority: "medium",
        client_id: null,
      },
      ...prev,
    ]);
    setTitle("");
  }

  return (
    <>
      <section className="surface-panel flex flex-col gap-4 p-6 md:flex-row md:items-end">
        <div className="flex-1">
          <label className="text-xs font-semibold uppercase tracking-wide text-muted">
            Deal title
          </label>
          <input
            className="input-field"
            placeholder="Premium advisory retainer - APAC"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <Button type="button" className="min-h-[44px] shrink-0" onClick={addDeal}>
          Create deal
        </Button>
      </section>

      <div className="-mx-1 overflow-x-auto pb-2 pt-1">
        <div className="flex min-w-[720px] gap-4 px-1">
          {stageKeys.map((stage) => {
            const stageDeals = byStage(stage);
            return (
              <div key={stage} className="surface-panel flex w-56 shrink-0 flex-col">
                <div className="border-b px-3 py-3">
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
                  {stageDeals.map((d) => (
                    <Link
                      key={d.id}
                      href={`/deals/${d.id}`}
                      className="surface-panel block p-3 text-sm transition-all hover:border-accent/50 hover:shadow-sm"
                    >
                      <p className="font-medium text-foreground">{d.title}</p>
                      {d.client_id && (
                        <p className="mt-0.5 text-xs text-muted">{demoClientName(d.client_id)}</p>
                      )}
                      <div className="mt-2 flex items-center gap-1.5">
                        <PriorityDot priority={d.priority} />
                        <span className="text-xs text-muted">{d.priority}</span>
                      </div>
                    </Link>
                  ))}
                  {stageDeals.length === 0 && (
                    <p className="px-1 py-4 text-center text-xs text-muted/60">Empty</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
