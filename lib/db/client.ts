import "server-only";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as sqliteVec from "sqlite-vec";
import path from "node:path";
import * as schema from "./schema";

type Schema = typeof schema;
type DrizzleDb = BetterSQLite3Database<Schema>;

// Lazy connection. Opening better-sqlite3 + loading the vec0 extension at
// module load time blows up in two places that don't actually want a DB:
//
//   1. `next build`'s "Collecting page data" step imports every route module
//      in 7 worker processes — each tries to open the same SQLite file and
//      they collide (SQLITE_BUSY).
//   2. Tooling that imports query modules for type extraction etc.
//
// Instead we open the DB on first real use. The exported `db` and
// `sqliteConn` are Proxies that initialize on first property access and then
// forward everything to the real instances. Callers don't change.

let _sqlite: Database.Database | null = null;
let _db: DrizzleDb | null = null;

function ensure(): void {
  if (_db && _sqlite) return;
  const dbPath = process.env.DATABASE_PATH || "./data/serenity.db";
  _sqlite = new Database(path.resolve(dbPath));
  _sqlite.pragma("journal_mode = WAL");
  _sqlite.pragma("foreign_keys = ON");
  sqliteVec.load(_sqlite);
  _db = drizzle(_sqlite, { schema });
}

export const db: DrizzleDb = new Proxy({} as DrizzleDb, {
  get(_target, prop, receiver) {
    ensure();
    return Reflect.get(_db as object, prop, receiver);
  },
});

export const sqliteConn: Database.Database = new Proxy({} as Database.Database, {
  get(_target, prop, receiver) {
    ensure();
    return Reflect.get(_sqlite as object, prop, receiver);
  },
});

export { schema };
