import Link from "next/link";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { auth, signOut } from "@/auth";
import { db } from "@/db";
import { comments, messages } from "@/db/schema";

export const metadata = { title: { default: "Dashboard", template: "%s | Dashboard" }, robots: { index: false, follow: false } };

const NAV: [string, string, string[]][] = [
  ["/dashboard", "Overview & analytics", ["admin", "editor", "author"]],
  ["/dashboard/posts", "Posts & reviews", ["admin", "editor", "author"]],
  ["/dashboard/categories", "Categories", ["admin", "editor"]],
  ["/dashboard/tags", "Tags", ["admin", "editor"]],
  ["/dashboard/media", "Media", ["admin", "editor", "author"]],
  ["/dashboard/seo", "SEO, GEO & AIEO scores", ["admin", "editor"]],
  ["/dashboard/indexing", "Instant indexing", ["admin", "editor"]],
  ["/dashboard/schema", "Schema & AI agents", ["admin", "editor"]],
  ["/dashboard/comments", "Comments", ["admin", "editor"]],
  ["/dashboard/messages", "Messages", ["admin", "editor"]],
  ["/dashboard/users", "Users & roles", ["admin"]],
  ["/dashboard/settings", "Settings: SEO, GEO, AIEO", ["admin"]],
  ["/dashboard/profile", "My profile", ["admin", "editor", "author", "subscriber"]],
];

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");
  const role = session.user.role;
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(messages).where(eq(messages.read, false));
  const [{ c }] = await db.select({ c: sql<number>`count(*)` }).from(comments).where(eq(comments.status, "pending"));
  return (
    <div className="min-h-screen bg-paper md:flex">
      <aside className="border-b border-line bg-surface p-4 md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <Link href="/" className="font-serif text-xl font-semibold">← View site</Link>
        <p className="mt-3 text-xs text-muted">{session.user.name} · {role}</p>
        <nav aria-label="Dashboard" className="mt-4 flex gap-1 overflow-x-auto md:flex-col">
          {NAV.filter(([, , r]) => r.includes(role)).map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm hover:bg-accent-soft">
              {label}{href.endsWith("comments") && c > 0 && <span className="ml-2 rounded-full bg-accent px-1.5 text-xs text-white">{c}</span>}{href.endsWith("messages") && n > 0 && <span className="ml-2 rounded-full bg-accent px-1.5 text-xs text-white">{n}</span>}
            </Link>
          ))}
        </nav>
        <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }} className="mt-4"><button className="btn btn-ghost w-full justify-center">Sign out</button></form>
      </aside>
      <div className="min-w-0 flex-1 p-4 sm:p-8">{role === "subscriber" ? <p>Your account has no dashboard access. Ask an admin for the author role. <Link className="text-accent" href="/dashboard/profile">Edit profile</Link></p> : children}</div>
    </div>
  );
}
