"use client";

import Link from "next/link";
import clsx from "clsx";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  CheckSquare,
  Sparkles,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { readPreviewIdentity } from "@/lib/preview-auth";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "PU";
}

const nav: { href: string; label: string; icon: LucideIcon; color: string }[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, color: "#14b8a6" },
  { href: "/clients",   label: "Clients",   icon: Users,           color: "#3b82f6" },
  { href: "/deals",     label: "Deals",     icon: TrendingUp,      color: "#14b8a6" },
  { href: "/tasks",     label: "Tasks",     icon: CheckSquare,     color: "#f59e0b" },
  { href: "/ai",        label: "AI",        icon: Sparkles,        color: "#a78bfa" },
  { href: "/settings",  label: "Settings",  icon: Settings,        color: "#94a3b8" },
];

function SidebarLink({
  href,
  label,
  icon: Icon,
  color,
  active,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  color: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "group relative flex min-h-[40px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
        active
          ? "bg-white/10 text-white shadow-sm"
          : "text-zinc-400 hover:bg-white/6 hover:text-zinc-100",
      )}
    >
      {active && (
        <span
          className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full"
          style={{ background: color }}
          aria-hidden
        />
      )}
      <span
        className={clsx(
          "flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg transition-all duration-150",
          active ? "shadow-sm" : "group-hover:bg-white/6",
        )}
        style={active ? { background: color + "22" } : undefined}
      >
        <Icon
          size={15}
          strokeWidth={active ? 2.5 : 2}
          style={active ? { color } : undefined}
          className={clsx(!active && "text-zinc-500 group-hover:text-zinc-300")}
        />
      </span>
      {label}
    </Link>
  );
}

function MobileNavItem({
  href,
  label,
  icon: Icon,
  color,
  active,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  color: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "flex shrink-0 flex-col items-center gap-1 rounded-xl px-3 py-2 text-[10px] font-semibold transition-all",
        active
          ? "text-foreground"
          : "text-muted hover:text-foreground/70",
      )}
    >
      <span
        className={clsx(
          "flex h-8 w-8 items-center justify-center rounded-lg transition-all",
          active ? "shadow-sm" : "",
        )}
        style={active ? { background: color + "20", border: `1px solid ${color}44` } : undefined}
      >
        <Icon
          size={16}
          strokeWidth={active ? 2.5 : 2}
          style={active ? { color } : undefined}
        />
      </span>
      {label}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);
  const [previewIdentity, setPreviewIdentity] = useState<{
    email: string | null;
    fullName: string | null;
  }>({ email: null, fullName: null });

  // Read after mount on purpose: the identity lives in localStorage, and reading it during
  // render would make the server and client HTML differ.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewIdentity(readPreviewIdentity());
  }, []);

  return (
    <div className="flex min-h-[100dvh] bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-[100dvh] w-64 shrink-0 flex-col bg-sidebar-bg px-3 py-5 md:flex lg:w-68 lg:px-4">
        {/* Logo */}
        <Link
          href="/dashboard"
          className="mb-6 flex min-h-[48px] items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-white/6"
        >
          <BrandMark size={30} className="shrink-0 shadow-sm ring-1 ring-white/15" />
          <div className="min-w-0">
            <span className="block font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-tight text-white">
              Dealflow AI
            </span>
            <span className="block text-[10px] font-medium tracking-wide text-zinc-500">
              YOUR PIPELINE
            </span>
          </div>
        </Link>

        <nav className="flex flex-1 flex-col gap-1.5" aria-label="Main">
          {nav.map((item) => (
            <SidebarLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              color={item.color}
              active={isActive(item.href)}
            />
          ))}
        </nav>

        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Focus today
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-300">
            Move active deals, clear overdue tasks, then run AI follow-up drafts.
          </p>
        </div>

        {(previewIdentity.email || previewIdentity.fullName) && (
          <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Signed in
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-[10px] font-semibold text-zinc-200">
                {initials(previewIdentity.fullName || "Preview User")}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-zinc-200">
                  {previewIdentity.fullName || "Preview User"}
                </p>
                <p className="truncate text-[11px] text-zinc-400">
                  {previewIdentity.email || "preview@dealflow.app"}
                </p>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile header */}
      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm md:hidden">
          <div className="flex items-center justify-between px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <BrandMark size={26} className="shrink-0 ring-1 ring-black/[0.06]" />
              <span className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-tight text-foreground">
                Dealflow AI
              </span>
            </Link>
            {(previewIdentity.email || previewIdentity.fullName) && (
              <div className="flex min-w-0 items-center gap-2 rounded-full border border-border bg-background px-2 py-1">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-white">
                  {initials(previewIdentity.fullName || "Preview User")}
                </span>
                <span className="truncate text-xs font-medium text-muted">
                  {previewIdentity.fullName || "Preview User"}
                </span>
              </div>
            )}
          </div>
          <nav
            className="flex gap-1 overflow-x-auto px-2 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Main"
          >
            {nav.map((item) => (
              <MobileNavItem
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                color={item.color}
                active={isActive(item.href)}
              />
            ))}
          </nav>
        </header>

        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[min(100%,84rem)] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
            <div className="pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
