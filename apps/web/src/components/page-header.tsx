import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  children?: ReactNode;
};

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-6 border-b border-border pb-7 sm:gap-8 sm:pb-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <div className="relative space-y-2.5 pl-4 sm:pl-5">
          <span
            className="pointer-events-none absolute bottom-0 left-0 top-0 w-[3px] rounded-sm bg-accent"
            aria-hidden
          />
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-foreground sm:text-[2rem] sm:leading-[1.15]">
            {title}
          </h1>
          {description ? (
            <p className="max-w-2xl text-[15px] leading-relaxed text-muted">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {children ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:pb-0.5">
          {children}
        </div>
      ) : null}
    </header>
  );
}
