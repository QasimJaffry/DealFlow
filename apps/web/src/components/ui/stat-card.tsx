import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  icon: Icon,
  danger,
  accent,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  danger?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="surface-panel surface-stat p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          {label}
        </p>
        <Icon
          size={14}
          strokeWidth={2}
          className={`mt-0.5 shrink-0 ${danger ? "text-danger/35" : "text-muted/30"}`}
        />
      </div>
      <p
        className={`mt-4 font-[family-name:var(--font-display)] text-3xl font-semibold tabular-nums ${
          danger ? "text-danger" : accent ? "text-accent" : "text-foreground"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
