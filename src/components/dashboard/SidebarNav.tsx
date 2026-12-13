"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { NavItem, NavSection } from "./nav";

export type { NavItem, NavSection } from "./nav";

const isActive = (pathname: string, href: string) =>
  href === "/dashboard"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

export function SidebarNav({
  sections,
  badges,
  onNavigate,
}: {
  sections: NavSection[];
  badges: Record<string, number>;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const activeRef = useRef<HTMLAnchorElement>(null);

  // Keep the current section visible when the sidebar itself scrolls.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  return (
    <nav aria-label="Dashboard" className="space-y-5">
      {sections.map((section) => (
        <div key={section.title}>
          <p className="px-3 text-[11px] font-semibold tracking-widest text-muted uppercase">
            {section.title}
          </p>
          <ul className="mt-1.5 space-y-0.5">
            {section.items.map((item) => {
              const active = isActive(pathname, item.href);
              const badge = badges[item.href] ?? 0;
              return (
                <li key={item.href}>
                  <Link
                    ref={active ? activeRef : undefined}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-accent-soft font-medium text-accent"
                        : "text-ink/80 hover:bg-accent-soft/60 hover:text-ink"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${active ? "bg-accent" : "bg-line"}`}
                    />
                    <span className="truncate">{item.label}</span>
                    {badge > 0 && (
                      <span
                        className="ml-auto min-w-5 rounded-full bg-accent px-1.5 py-0.5 text-center text-[11px] leading-none font-semibold text-white"
                        aria-label={`${badge} pending`}
                      >
                        {badge > 99 ? "99+" : badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
