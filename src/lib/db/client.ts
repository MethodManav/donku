import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { initializeSchema } from "@/lib/db/schema";
import { seedDatabaseIfEmpty } from "@/lib/db/seed";

const globalForDb = globalThis as unknown as {
  __donkuDb?: Database.Database;
};

export function getDb(): Database.Database {
  if (globalForDb.__donkuDb) {
    return globalForDb.__donkuDb;
  }

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const dbPath =
    process.env.DONKU_DB_PATH || path.join(dataDir, "donku.db");

  const db = new Database(dbPath, { timeout: 15000 });
  db.pragma("busy_timeout = 15000");

  try {
    db.pragma("journal_mode = WAL");
  } catch {
    // Ignore transient lock when parallel build workers set WAL mode simultaneously
  }
  db.pragma("foreign_keys = ON");

  // Serialize schema creation & initial seed across parallel Next.js build workers
  const bootstrap = db.transaction(() => {
    initializeSchema(db);
    seedDatabaseIfEmpty(db);
  });
  bootstrap.immediate();

  globalForDb.__donkuDb = db;
  return db;
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}
