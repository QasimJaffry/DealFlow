import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  children?: ReactNode;
};

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <header className="page-hero">
      <div className="relative z-10 flex flex-col gap-6 sm:gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="page-hero-eyebrow">Workspace</p>
          <h1 className="page-hero-title">{title}</h1>
          {description ? (
            <p className="page-hero-sub">{description}</p>
          ) : null}
        </div>
        {children ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:pb-0.5">
            {children}
          </div>
        ) : null}
      </div>
    </header>
  );
}
