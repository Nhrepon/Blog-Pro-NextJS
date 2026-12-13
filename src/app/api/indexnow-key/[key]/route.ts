import { loadSettings } from "@/lib/queries";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const st = await loadSettings();
  if (!st.indexNowKey || key !== st.indexNowKey) return new Response("Not found", { status: 404 });
  return new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
