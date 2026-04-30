"use client";

import Link from "next/link";
import clsx from "clsx";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  CheckSquare,
  Sparkles,
  Settings,
  type LucideIcon,
} from "lucide-react";

const nav: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/deals", label: "Deals", icon: TrendingUp },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/ai", label: "AI", icon: Sparkles },
  { href: "/settings", label: "Settings", icon: Settings },
];

function SidebarLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "group flex min-h-[40px] items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-100",
        active
          ? "bg-white/10 text-white"
          : "text-zinc-400 hover:bg-white/8 hover:text-zinc-100",
      )}
    >
      <Icon
        size={16}
        strokeWidth={active ? 2.5 : 2}
        className={clsx(
          "shrink-0 transition-colors duration-100",
          active
            ? "text-accent-light"
            : "text-zinc-500 group-hover:text-zinc-300",
        )}
      />
      {label}
    </Link>
  );
}

function MobilePill({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "inline-flex min-h-[36px] shrink-0 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
        active
          ? "border-accent bg-accent text-white"
          : "border-border bg-surface text-muted hover:border-foreground/20 hover:text-foreground",
      )}
    >
      {label}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-[100dvh] bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-[100dvh] w-64 shrink-0 flex-col bg-sidebar-bg px-3 py-5 md:flex lg:w-72 lg:px-4">
        <Link
          href="/dashboard"
          className="mb-6 flex min-h-[44px] items-center gap-2.5 rounded-md px-2 py-2 transition-colors hover:bg-white/6"
        >
          <TrendingUp
            size={17}
            strokeWidth={2.5}
            className="shrink-0 text-accent-light"
          />
          <span className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-tight text-white">
            Dealflow AI
          </span>
        </Link>

        <nav className="flex flex-1 flex-col gap-0.5" aria-label="Main">
          {nav.map((item) => (
            <SidebarLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              active={isActive(item.href)}
            />
          ))}
        </nav>

        <div className="border-t border-white/8 pt-4">
          <p className="px-2 text-xs text-zinc-600">
            Deals, clients, tasks &amp; AI in one place.
          </p>
        </div>
      </aside>

      {/* Mobile */}
      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-border bg-surface shadow-sm md:hidden">
          <div className="flex items-center px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <Link href="/dashboard" className="flex items-center gap-2">
              <TrendingUp
                size={15}
                strokeWidth={2.5}
                className="shrink-0 text-accent"
              />
              <span className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-tight text-foreground">
                Dealflow AI
              </span>
            </Link>
          </div>
          <nav
            className="-mx-1 flex gap-1.5 overflow-x-auto px-4 pb-3 pt-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Main"
          >
            {nav.map((item) => (
              <MobilePill
                key={item.href}
                href={item.href}
                label={item.label}
                active={isActive(item.href)}
              />
            ))}
          </nav>
        </header>

        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[min(100%,80rem)] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
            <div className="pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
