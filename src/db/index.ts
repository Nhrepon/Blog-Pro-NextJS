import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import * as schema from "./schema";

const path = process.env.DATABASE_PATH || "./data/blog.db";
const g = globalThis as unknown as { __sqlite?: Database.Database };

if (!g.__sqlite) {
  mkdirSync(dirname(path), { recursive: true });
  g.__sqlite = new Database(path);
  g.__sqlite.pragma("journal_mode = WAL");
  g.__sqlite.pragma("synchronous = NORMAL");
  g.__sqlite.pragma("foreign_keys = ON");
}

export const db = drizzle(g.__sqlite, { schema });
