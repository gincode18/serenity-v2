import "server-only";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as sqliteVec from "sqlite-vec";
import path from "node:path";
import * as schema from "./schema";

const dbPath = process.env.DATABASE_PATH || "./data/serenity.db";
const sqlite = new Database(path.resolve(dbPath));
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
sqliteVec.load(sqlite);

export const db = drizzle(sqlite, { schema });
export const sqliteConn = sqlite;
export { schema };
