"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SidebarNav } from "./SidebarNav";
import type { NavSection } from "./nav";

interface Props {
  siteName: string;
  userName: string;
  userEmail: string;
  role: string;
  sections: NavSection[];
  badges: Record<string, number>;
  signOutAction: () => Promise<void>;
}

const initials = (name?: string | null, email?: string | null) => {
  const src = (name?.trim() || email?.split("@")[0] || "?").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  const text = parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : src.slice(0, 2);
  return text.toUpperCase();
};

export function DashboardShell({
  siteName,
  userName,
  userEmail,
  role,
  sections,
  badges,
  signOutAction,
}: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Close the mobile drawer on any navigation so it never covers the new page.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Move focus into the drawer on open (focus trap-lite) and back on close.
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      closeRef.current?.focus();
    } else if (wasOpen.current) {
      wasOpen.current = false;
      document.getElementById("dashboard-menu-button")?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const sidebarBody = (
    <>
      <div className="flex items-center gap-3 px-1">
        <a
          href="/"
          className="min-w-0 font-serif text-xl font-semibold tracking-tight text-ink hover:text-accent"
        >
          <span className="truncate">{siteName}</span>
        </a>
        <span className="ml-auto shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold tracking-wide text-accent uppercase">
          {role}
        </span>
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-xl border border-line bg-paper px-3 py-2.5">
        <span
          aria-hidden
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white"
        >
          {initials(userName, userEmail)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{userName}</span>
          <span className="block truncate text-xs text-muted">{userEmail}</span>
        </span>
      </div>

      <div className="mt-6">
        <SidebarNav sections={sections} badges={badges} onNavigate={() => setOpen(false)} />
      </div>

      <div className="mt-auto space-y-2 pt-6">
        <a
          href="/"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink/80 transition-colors hover:bg-accent-soft/60 hover:text-ink"
        >
          <span aria-hidden>←</span> View site
        </a>
        <form action={signOutAction}>
          <button
            type="submit"
            className="btn btn-ghost w-full justify-center text-sm"
          >
            Sign out
          </button>
        </form>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop: sticky left sidebar, own scroll, never scrolls away */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto border-r border-line bg-surface p-4 md:flex">
        {sidebarBody}
      </aside>

      {/* Mobile top bar: menu button always reachable */}
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-surface px-4 py-3 md:hidden">
        <button
          id="dashboard-menu-button"
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="dashboard-drawer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-sm font-medium"
        >
          <span aria-hidden className="text-base leading-none">
            ☰
          </span>
          Menu
        </button>
        <span className="min-w-0 truncate font-serif text-lg font-semibold">{siteName}</span>
        <span className="ml-auto shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold tracking-wide text-accent uppercase">
          {role}
        </span>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div
          id="dashboard-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
          className="fixed inset-0 z-50 md:hidden"
        >
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full bg-ink/50"
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-line bg-surface p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-medium text-muted">Dashboard</span>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg border border-line px-2.5 py-1 text-sm"
              >
                ✕ Close
              </button>
            </div>
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}
