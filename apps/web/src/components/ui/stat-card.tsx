import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  icon: Icon,
  danger,
  accent,
  tone,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  danger?: boolean;
  accent?: boolean;
  tone?: "teal" | "red" | "blue" | "purple" | "green" | "amber";
}) {
  const resolvedTone = tone ?? (danger ? "red" : accent ? "purple" : "teal");

  return (
    <div className={`stat-card stat-card--${resolvedTone}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">
          {label}
        </p>
        <Icon
          size={14}
          strokeWidth={2}
          className="mt-0.5 shrink-0 text-foreground/35"
        />
      </div>
      <p className="mt-4 font-[family-name:var(--font-display)] text-3xl font-semibold tabular-nums text-foreground">
        {value}
      </p>
    </div>
  );
}
