import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";

config({ path: ".env.local" });

export default defineConfig({
  dialect: "sqlite",
  schema: "./lib/db/schema.ts",
  out: "./lib/db/migrations",
  dbCredentials: {
    url: process.env.DATABASE_PATH || "./data/serenity.db",
  },
  // Hide the sqlite-vec virtual table (and its shadow tables) from
  // drizzle-kit studio — it spawns its own SQLite connection that doesn't
  // load extensions, so any read of `journal_embeddings*` errors with
  // "no such module: vec0".
  tablesFilter: ["!journal_embeddings*"],
  strict: true,
  verbose: true,
});
