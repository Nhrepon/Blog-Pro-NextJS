import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { eq, sql } from "drizzle-orm";
import { auth, signOut } from "@/auth";
import { db } from "@/db";
import { comments, messages } from "@/db/schema";
import { getSettings } from "@/lib/queries";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { NAV_SECTIONS, SECTIONS_FOR_ROLE } from "@/components/dashboard/nav";

export const metadata = {
  title: { default: "Dashboard", template: "%s | Dashboard" },
  robots: { index: false, follow: false },
};

const STAFF_ROLES = ["admin", "editor", "author"];

// Longest nav href that matches the current path ("/dashboard" itself is
// exact-only, everything else is a prefix so /dashboard/posts/new is Posts).
function allowedFor(role: string, pathname: string): boolean {
  let best: { href: string; roles: string[] } | null = null;
  for (const s of NAV_SECTIONS) {
    for (const item of s.items) {
      const matches =
        item.href === "/dashboard"
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (matches && (!best || item.href.length > best.href.length)) best = item;
    }
  }
  return best ? best.roles.includes(role) : true;
}

export default async function DashLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session) redirect("/login");

  const role = session.user.role;
  const pathname = (await headers()).get("x-pathname") ?? "/dashboard";

  // One guard for every role: the sidebar config is the source of truth.
  // Subscribers (and unknown roles) land on their profile, everyone else
  // is sent back to the overview. Pages keep their own checks as backup.
  if (!allowedFor(role, pathname)) {
    redirect(STAFF_ROLES.includes(role) ? "/dashboard" : "/dashboard/profile");
  }

  const sections = SECTIONS_FOR_ROLE(role);
  const limited = !STAFF_ROLES.includes(role);

  // Only fetch counts the nav will actually show for this role.
  const showComments = sections.some((s) => s.items.some((i) => i.href === "/dashboard/comments"));
  const showMessages = sections.some((s) => s.items.some((i) => i.href === "/dashboard/messages"));
  const [msgCount, cmtCount, settings] = await Promise.all([
    showMessages
      ? db.select({ n: sql<number>`count(*)` }).from(messages).where(eq(messages.read, false))
      : Promise.resolve(null),
    showComments
      ? db
          .select({ c: sql<number>`count(*)` })
          .from(comments)
          .where(eq(comments.status, "pending"))
      : Promise.resolve(null),
    getSettings(),
  ]);

  const badges: Record<string, number> = {};
  if (showComments && cmtCount) badges["/dashboard/comments"] = cmtCount[0]?.c ?? 0;
  if (showMessages && msgCount) badges["/dashboard/messages"] = msgCount[0]?.n ?? 0;

  async function signOutAction() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <div className="min-h-dvh bg-paper md:flex">
      <DashboardShell
        siteName={settings.siteName}
        userName={session.user.name ?? "Account"}
        userEmail={session.user.email ?? ""}
        role={role}
        sections={sections}
        badges={badges}
        signOutAction={signOutAction}
      />
      <div className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto w-full max-w-6xl">
          {limited && (
            <p className="mb-6 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">
              Your account has limited dashboard access. You can update your
              profile below — ask an admin if you need the author role.
            </p>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
