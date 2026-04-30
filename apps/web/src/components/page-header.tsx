import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  children?: ReactNode;
};

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <header className="mb-10 flex flex-col gap-8 border-b border-border pb-10 sm:mb-12 sm:pb-12 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <div className="relative space-y-3 pl-5 sm:pl-7">
          <span
            className="pointer-events-none absolute bottom-0 left-0 top-0 w-1 rounded-sm bg-accent"
            aria-hidden
          />
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-foreground sm:text-[2.1rem] sm:leading-[1.15]">
            {title}
          </h1>
          {description ? (
            <p className="max-w-2xl text-base leading-relaxed text-muted">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {children ? (
        <div className="flex shrink-0 flex-wrap items-center gap-3 lg:pb-0.5">
          {children}
        </div>
      ) : null}
    </header>
  );
}
