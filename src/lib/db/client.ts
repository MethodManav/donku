import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { initializeSchema } from "@/lib/db/schema";
import { seedDatabaseIfEmpty } from "@/lib/db/seed";

const globalForDb = globalThis as unknown as {
  __donkuDb?: Database.Database;
  __donkuDbPath?: string;
};

function resolveWritableDbPath(): string {
  if (process.env.DONKU_DB_PATH) {
    try {
      const dir = path.dirname(process.env.DONKU_DB_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.accessSync(dir, fs.constants.W_OK);
      return process.env.DONKU_DB_PATH;
    } catch {
      // Fall through to tmpdir if custom path isn't writable
    }
  }

  const localDataDir = path.join(process.cwd(), "data");
  const localDbPath = path.join(localDataDir, "donku.db");

  // Prefer workspace ./data/donku.db when writable (local dev / persistent VPS)
  if (!process.env.VERCEL && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
    try {
      if (!fs.existsSync(localDataDir)) {
        fs.mkdirSync(localDataDir, { recursive: true });
      }
      fs.accessSync(localDataDir, fs.constants.W_OK);
      return localDbPath;
    } catch {
      // Read-only workspace (container / serverless) -> fall through to tmpdir
    }
  }

  // Serverless / read-only filesystem fallback: /tmp/donku-data/donku.db
  try {
    const tmpDir = path.join(os.tmpdir(), "donku-data");
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    const tmpDbPath = path.join(tmpDir, "donku.db");
    // Copy pre-seeded DB if shipped in read-only bundle and /tmp DB doesn't exist yet
    if (!fs.existsSync(tmpDbPath) && fs.existsSync(localDbPath)) {
      try {
        fs.copyFileSync(localDbPath, tmpDbPath);
      } catch {
        // Ignore copy error and seed fresh in /tmp
      }
    }
    return tmpDbPath;
  } catch {
    return ":memory:";
  }
}

export function getDb(): Database.Database {
  if (globalForDb.__donkuDb && globalForDb.__donkuDb.open) {
    return globalForDb.__donkuDb;
  }

  const targetPath = resolveWritableDbPath();
  let db: Database.Database;

  try {
    db = new Database(targetPath, { timeout: 15000 });
  } catch (err) {
    console.warn(
      `[donku-db] Failed to open SQLite at ${targetPath}, falling back to :memory::`,
      err
    );
    db = new Database(":memory:");
  }

  db.pragma("busy_timeout = 15000");

  try {
    db.pragma("journal_mode = WAL");
  } catch {
    // Ignore when WAL isn't supported on virtual/tmp/memory filesystems
  }
  db.pragma("foreign_keys = ON");

  // Serialize schema creation & initial seed across parallel Next.js build workers
  const bootstrap = db.transaction(() => {
    initializeSchema(db);
    seedDatabaseIfEmpty(db);
  });
  bootstrap.immediate();

  globalForDb.__donkuDb = db;
  globalForDb.__donkuDbPath = targetPath;
  return db;
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}
