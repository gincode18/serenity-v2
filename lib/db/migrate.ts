import { config } from "dotenv";
config({ path: ".env.local" });

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as sqliteVec from "sqlite-vec";
import path from "node:path";

const dbPath = process.env.DATABASE_PATH || "./data/serenity.db";
const sqlite = new Database(path.resolve(dbPath));
sqlite.pragma("journal_mode = WAL");
sqliteVec.load(sqlite);

const db = drizzle(sqlite);
migrate(db, { migrationsFolder: "./lib/db/migrations" });

console.log(`Migrations applied to ${path.resolve(dbPath)}`);
sqlite.close();
