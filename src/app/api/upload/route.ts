import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { auth } from "@/auth";
import { db } from "@/db";
import { media } from "@/db/schema";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./data/uploads";
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role === "subscriber") return Response.json({ error: "Forbidden" }, { status: 403 });
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file" }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: "Only JPG, PNG, WebP, GIF or AVIF images" }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return Response.json({ error: "Max 5 MB" }, { status: 400 });
  const name = `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  const url = `/uploads/${name}`;
  await db.insert(media).values({ url, filename: file.name.slice(0, 120), mime: file.type, size: file.size, uploadedBy: Number(session.user.id) });
  return Response.json({ url });
}
