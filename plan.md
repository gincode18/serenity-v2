# Serenity v2 — Migration Plan: Supabase → SQLite + Drizzle + JWT

**Source**: [serenity-ai-frontend/](../serenity-ai-frontend/) (Next.js 15 + Supabase)
**Target**: [serenity-v2-ui/](./) (Next.js 16.2.6 + SQLite + Drizzle + custom JWT)
**Deploy target**: Raspberry Pi + Cloudflare Tunnel, custom domain
**Out of scope (for now)**: the Flask ML backend — we keep the HTTP contract intact and revisit later.

## Decisions locked in
- **Auth**: open registration, gated by an `ALLOWED_EMAILS` env var allowlist (comma-separated). Public `/register` page exists but rejects emails not on the list.
- **Scope**: **drop** AWS Polly + Transcribe (no AWS SDK deps, no AWS env vars). **Keep** Telegram bot, Connections / Discover People, Gemini, ElevenLabs, Spline.
- **Data layer**: **Drizzle ORM** on top of `better-sqlite3`, with `drizzle-kit` for migrations.

---

## 1. Is it doable? — Yes, with caveats

The frontend, API routes, and most business logic port over cleanly. The hard parts are all in the **data layer**, and they are all solvable:

| Supabase / Postgres feature used | SQLite replacement | Difficulty |
|---|---|---|
| `auth.users` + Supabase Auth (sessions, cookies, middleware) | Custom users table + bcrypt + JWT in httpOnly cookie | Medium |
| Row Level Security (RLS) policies on every table | Per-route `userId` checks in API handlers + Drizzle `where` clauses | Medium (mechanical, but every route) |
| `pgvector` (768-dim embeddings, `<=>` cosine, ivfflat index) | `sqlite-vec` extension (better-sqlite3 loadable extension) | Medium |
| `TEXT[]` arrays (`mood_tags`, `keywords`, `tags`, `sentences`, `recommended_moods`) | JSON column (`text` mode `json`) | Easy |
| `JSONB` (`nearby_places`, `latest_articles`, `location`) | JSON column | Easy |
| `UUID DEFAULT uuid_generate_v4()` | `text` PK with `crypto.randomUUID()` default | Easy |
| `TIMESTAMP WITH TIME ZONE DEFAULT NOW()` | `integer` (unix ms) or `text` ISO, with `$defaultFn` | Easy |
| 20+ plpgsql RPC functions (`get_dashboard_insights`, `match_journals`, `generate_user_recommendations`, similarity calcs, etc.) | Rewrite in TypeScript using Drizzle query builder / raw SQL helpers | **Hardest** — bulk of the work |
| `GIN` indexes on arrays, `IVFFLAT` on vectors | Standard B-tree indexes + sqlite-vec virtual table for vectors | Easy/Medium |
| Supabase Storage | Not currently used (no buckets referenced in code we read) | n/a |
| Realtime / Postgres changes | Not currently used | n/a |

**The bet**: a single Pi-hosted SQLite database is *more* than enough for personal/small-group usage. SQLite + WAL on a Pi 4/5 with an SSD will easily out-perform a free-tier Supabase project for this app's read patterns.

---

## 2. Inventory of what we're migrating

### 2.1 Tables (from `migrations/20250117051035_heavy_pond.sql` + later patches)
1. `journals` — title, content, summary, `mood_tags[]`, `embedding vector(768)`, `keywords[]`, `latest_articles jsonb`, `nearby_places jsonb`, `sentences[]`, `tags[]`, `is_processing`, `location`, `song`
2. `activities` — catalog: title, description, category, `recommended_moods[]`, difficulty, duration, `tags[]`
3. `user_activities` — user_id, activity_id, status, notes, planned_at, completed_at, difficulty_rating, reflection
4. `chats` — chat sessions
5. `chat_messages` — per-message rows
6. `telegram_users` — telegram bot link
7. `telegram_messages` — telegram chat history
8. `mood_feedback` — user-submitted mood corrections
9. `user_context` — entity-based memory (name/type/value)
10. `user_profiles` — display_name, bio, profile_picture_url, is_discoverable, preferences
11. `user_recommendations` — generated suggestions of other users to connect with
12. `user_connections` — accepted/pending friend-like connections
13. `connection_messages` — DMs between connected users
14. **`users`** *(new — replaces `auth.users`)* — id, email (unique), password_hash, created_at

### 2.2 Postgres functions to port (rewrite as TS modules under `lib/db/queries/`)
Grouped by route they back:
- **Dashboard**: `get_dashboard_insights(user_id, days_back)` → `lib/db/queries/dashboard.ts`
- **Mood**: `get_mood_trends`, `calculate_mood_similarity`
- **Journals**: `match_journals` (vector search), `get_journals_by_date`, `get_journal_stats_by_period`
- **Activities**: `get_recommended_activities`, `calculate_activity_similarity`
- **Chats**: `get_user_chats`, `get_chat_messages`, `delete_chat`
- **Telegram**: `get_telegram_chat_history`
- **User context**: `get_user_context`, `calculate_context_similarity`
- **Connections**: `generate_user_recommendations`, `get_user_connections`, `get_connection_messages`, `request_connection`, `accept_connection`, `reject_connection`

Each is a pure read/write — Drizzle + a little raw SQL handles all of them. The vector-similarity ones (`match_journals`, `calculate_mood_similarity`) will use `sqlite-vec`'s `vec_distance_cosine`.

### 2.3 API routes (21 total — all under [src/app/api/](../serenity-ai-frontend/src/app/api/))
`activities`, `chat`, `chat/[chatId]`, `chat/mock`, `connection-messages`, `dashboard-insights`, `journal`, `journal/[id]`, `journal/webhook`, `mood-feedback`, `recommended-activities`, `telegram`, `telegram/webhook`, `telegram-user`, `user-activities`, `user-activities/[id]`, `user-connections`, `user-context`, `user-context/[id]`, `user-profile`, `user-recommendations`

Plus **new** auth routes: `auth/register`, `auth/login`, `auth/logout`, `auth/me`.

### 2.4 Protected page routes (under `(protected)/`)
`activities`, `chat`, `connections`, `dashboard`, `insights`, `journal`, `profile`, `user` — these are UI shells; mostly mechanical to copy after the data layer is ready.

### 2.5 External integrations to preserve as-is
- **Gemini AI** (`@google/generative-ai`) — embeddings (`embedding-001`, 768-dim) + chat (`gemini-2.5-flash`)
- **Flask ML API** (`NEXT_PUBLIC_FLASK_API_URL`) — async journal processing via webhook callback
- **ElevenLabs** — TTS
- **Telegram Bot** — webhook endpoint

### 2.6 Dropped (decided)
- **AWS Polly + Transcribe** — remove `@aws-sdk/client-polly`, `@aws-sdk/client-transcribe`, `@aws-sdk/client-transcribe-streaming` from deps. Strip any UI affordances tied to them (voice journaling via Transcribe, Polly TTS). If a feature *only* worked through AWS, drop the feature; if ElevenLabs can cover it, route through ElevenLabs instead.

---

## 3. Target architecture

### 3.1 Tech choices
- **DB**: SQLite via [`better-sqlite3`](https://www.npmjs.com/package/better-sqlite3) (synchronous, fastest on a Pi, supports loadable extensions). WAL mode on.
- **Vectors**: [`sqlite-vec`](https://github.com/asg017/sqlite-vec) loaded as an extension. 768-dim `float[]` stored in a `vec0` virtual table, joined to `journals` by `rowid`.
- **ORM**: [Drizzle](https://orm.drizzle.team) — `drizzle-orm/better-sqlite3` + `drizzle-kit` for migrations. Type-safe and lightweight.
- **Auth**: email + password (bcrypt) → JWT (HS256) in an httpOnly, Secure, SameSite=Lax cookie. Use [`jose`](https://www.npmjs.com/package/jose) (Edge-runtime-compatible, important for middleware).
- **Validation**: `zod` at every API boundary.
- **Background work**: keep the Flask webhook pattern — async journal processing already works that way. For Pi-internal cron tasks (e.g. cleanup), use `node-cron` inside the server process or a systemd timer.

### 3.2 Directory layout (target)
```
serenity-v2-ui/
├── app/
│   ├── api/
│   │   ├── auth/{login,register,logout,me}/route.ts   ← NEW
│   │   ├── journal/...                                  ← ported
│   │   └── ... (all 21 routes ported 1:1)
│   ├── (protected)/...                                  ← ported pages
│   ├── login/page.tsx
│   └── register/page.tsx                                ← NEW
├── lib/
│   ├── db/
│   │   ├── client.ts          ← better-sqlite3 + sqlite-vec init
│   │   ├── schema.ts          ← Drizzle table definitions
│   │   ├── migrations/        ← drizzle-kit output
│   │   ├── seed.ts            ← seed activities catalog
│   │   └── queries/           ← one module per old plpgsql function
│   ├── auth/
│   │   ├── jwt.ts             ← sign/verify via jose
│   │   ├── password.ts        ← bcrypt wrappers
│   │   ├── session.ts         ← getSession(), requireAuth() for routes
│   │   └── cookie.ts          ← cookie helpers
│   ├── ai/
│   │   ├── gemini.ts          ← unchanged from old project
│   │   └── embeddings.ts
│   └── validators/            ← zod schemas per route
├── middleware.ts              ← JWT-aware, replaces Supabase middleware
├── components/                ← copied + adapted from old project
├── drizzle.config.ts
└── data/serenity.db           ← gitignored; mounted volume on Pi
```

### 3.3 Auth model in detail
- **Register**: `POST /api/auth/register` → check email against `ALLOWED_EMAILS` env allowlist (comma-separated, lowercased, trimmed) → 403 if not on list → hash password (bcrypt, cost 12) → insert user → issue JWT → set cookie.
- **Login**: `POST /api/auth/login` → verify hash → issue JWT → set cookie.
- **Logout**: clears cookie.
- **JWT payload**: `{ sub: userId, email, iat, exp }`. Expiry: 7 days, sliding refresh on each authenticated request.
- **Middleware** (`middleware.ts`): on protected paths, `jose.jwtVerify(cookie)` → if invalid, redirect to `/login`. If valid, pass through. (Same routes as old middleware: `/dashboard`, `/chat`, `/journal`, `/activities`, `/insights`, plus new ones we add.)
- **Server-side helper**: `requireAuth()` in route handlers — reads cookie, verifies, returns `{ userId }` or throws 401. Drop-in replacement for the old `requireAuth()` from `lib/supabase-server.ts`.
- **Secret**: `JWT_SECRET` env var, min 32 bytes random.

### 3.4 Where RLS used to live, we put `WHERE user_id = ?`
Every Drizzle query in a route handler must include `.where(eq(table.userId, session.userId))`. We'll add an ESLint custom rule *(stretch goal)* or — simpler — a `userScopedDb(userId)` factory that returns pre-scoped query helpers. Pragmatic choice: **manual `where`** + careful code review.

### 3.5 Vector search with `sqlite-vec`
```ts
// lib/db/client.ts
import Database from 'better-sqlite3';
import * as sqliteVec from 'sqlite-vec';
const sqlite = new Database('data/serenity.db');
sqlite.pragma('journal_mode = WAL');
sqliteVec.load(sqlite);
```
```sql
-- migration
CREATE VIRTUAL TABLE journal_embeddings USING vec0(
  journal_id text primary key,
  embedding float[768]
);
```
`match_journals` becomes:
```sql
SELECT j.*, vec_distance_cosine(e.embedding, ?) AS distance
FROM journal_embeddings e
JOIN journals j ON j.id = e.journal_id
WHERE j.user_id = ? AND distance < ?
ORDER BY distance ASC LIMIT ?;
```

---

## 4. Phased execution plan

We do this in vertical slices so the app is usable at the end of each phase, instead of a giant rewrite.

### Phase 0 — Project setup *(half a day)*
- Install deps: `better-sqlite3`, `sqlite-vec`, `drizzle-orm`, `drizzle-kit`, `jose`, `bcryptjs`, `zod`.
- Add `drizzle.config.ts`, `lib/db/client.ts`, `data/.gitkeep`, `.gitignore` for `data/*.db*`.
- Set up env vars: `JWT_SECRET`, `DATABASE_PATH`, `ALLOWED_EMAILS`, `GEMINI_API_KEY`, `FLASK_API_URL`, `ELEVEN_LABS_API_KEY`, `TELEGRAM_BOT_TOKEN`. (No AWS vars.)
- Verify Next.js 16 quirks against `node_modules/next/dist/docs/` (per AGENTS.md). Particularly: route handler signatures, middleware API, cookie helpers — these have moved between major versions.

### Phase 1 — Auth foundation *(1 day)*
- Define `users` table in `lib/db/schema.ts`.
- Implement `lib/auth/{password,jwt,session,cookie,allowlist}.ts`. `allowlist.ts` reads `ALLOWED_EMAILS` once at module load, returns `isAllowed(email)`.
- API routes: `/api/auth/register` (allowlist-gated), `/login`, `/logout`, `/me`.
- Pages: `/login`, `/register` (port styling from old `/login`). `/register` shows a clear "this email isn't on the allowlist — ask the admin" message on 403.
- `middleware.ts` with JWT verification.
- **Test**: allowed email registers → login → protected route works → logout works. Disallowed email gets 403 on register.

### Phase 2 — Schema + migrations *(1 day)*
- Define all 13 tables in Drizzle schema (text PKs with `crypto.randomUUID()` defaults, JSON columns for arrays/JSONB, integer timestamps).
- Define `journal_embeddings` virtual table via raw SQL migration.
- Indexes: per-user-id on every user-owned table; `journal_embeddings` virtual handles vector index automatically.
- `drizzle-kit generate` → review → `drizzle-kit migrate`.
- **Seed**: port the activities catalog from the old DB (`pnpm seed`).

### Phase 3 — Journal vertical slice *(2 days)*
- Port `/api/journal` (GET + POST), `/api/journal/[id]`, `/api/journal/webhook`.
- Port `lib/db/queries/journals.ts` covering `get_journals_by_date`, `get_journal_stats_by_period`, `match_journals`.
- Port `/(protected)/journal` page + components.
- Keep Flask async-processing flow exactly as-is — only the webhook handler's DB calls change.
- **Test**: create a journal → Flask callback updates it → vector search finds it.

### Phase 4 — Activities + dashboard *(2 days)*
- `/api/activities`, `/api/user-activities`, `/api/user-activities/[id]`, `/api/recommended-activities`, `/api/dashboard-insights`, `/api/mood-feedback`.
- Port `get_dashboard_insights`, `get_mood_trends`, `get_recommended_activities` to TS.
- Port `/(protected)/dashboard`, `/activities`, `/insights` pages.

### Phase 5 — Chat *(1–2 days)*
- `/api/chat`, `/api/chat/[chatId]`, `/api/chat/mock`.
- Port `get_user_chats`, `get_chat_messages`, `delete_chat`.
- Port `/(protected)/chat` page + components. Gemini streaming code unchanged.

### Phase 6 — User context + profile *(1 day)*
- `/api/user-context`, `/api/user-context/[id]`, `/api/user-profile`.
- Port `get_user_context`. Profile page.

### Phase 7 — Connections / discover people *(2 days — biggest plpgsql port)*
- `/api/user-recommendations`, `/api/user-connections`, `/api/connection-messages`.
- Port the four big functions: `calculate_mood_similarity`, `calculate_activity_similarity`, `calculate_context_similarity`, `generate_user_recommendations`, plus `request_connection`, `accept_connection`, `reject_connection`.
- This is the most algorithm-heavy slice — write unit tests against fixture data.

### Phase 8 — Telegram bot *(1 day)*
- `/api/telegram`, `/api/telegram/webhook`, `/api/telegram-user`.
- Port `get_telegram_chat_history`.

### Phase 9 — Pi deployment *(1 day)*
- `Dockerfile` (multi-stage, output `standalone` — `next.config.ts` change).
- `docker-compose.yml` mounting `./data` for the SQLite file.
- Cloudflare Tunnel config (`cloudflared` as a sibling container or systemd service).
- Production env file with rotated secrets.
- Backup script: nightly `sqlite3 .backup` to a second location on the Pi (and optionally push to S3/B2).
- **Smoke test** end-to-end through the public domain.

### Phase 10 — Polish *(open-ended)*
- Rate limiting on `/api/auth/*` (in-memory token bucket is fine for personal scale).
- CSRF on state-changing routes (double-submit cookie pattern; SameSite=Lax covers most browsers).
- Optional: switch bcrypt → argon2 if Pi CPU is fine with it.
- Optional: add a `/api/admin/health` endpoint for the tunnel health check.

**Rough total**: ~12–14 focused days of work. Doable in spurts over 3–4 weeks.

---

## 5. Risks & mitigations

| Risk | Mitigation |
|---|---|
| `sqlite-vec` is newer than `pgvector` and recall may differ | Spot-check top-K results vs. the old DB on a few queries before cutting over. If unhappy, we can fall back to brute-force cosine in TS (768-dim × a few thousand journals = milliseconds). |
| Next.js 16 has breaking changes vs. examples in our heads | Per AGENTS.md, read `node_modules/next/dist/docs/` for route handlers, middleware, and cookie APIs before writing each. Don't assume Next 15 patterns work. |
| Losing data when SD card dies on the Pi | Run on SSD over USB3, enable WAL, nightly backups off the Pi. |
| `better-sqlite3` requires native build on the Pi (ARM64) | Build in the Pi's Docker image during `docker build`; pin Node version. |
| One forgotten `WHERE user_id = ?` = cross-user data leak | Code-review checklist + integration test that hits each route as user A and asserts user B's data is invisible. |
| Service-role bypass habits from Supabase code | The old `lib/supabase-server.ts` exports an admin client that bypasses RLS — every place it's used needs an explicit `userId` filter when ported. Audit during the port. |
| Existing prod data needs to move | Out of scope for v1 — start fresh with empty SQLite. If migration matters later, a one-off Python/Node script `pg_dump`-to-`INSERT` works for ~13 tables. |

---

## 6. Still-open questions

1. **OK to start with a blank database** (no migration of your old Supabase rows)? Default assumption: yes.
2. Any specific emails you want pre-seeded in `ALLOWED_EMAILS` for the first run (e.g. `vishalkamboj9211@gmail.com`)?

---

## 7. Immediate next steps (when you say "go")

1. Phase 0: install deps and wire up `lib/db/client.ts` + a trivial smoke test that opens the DB and loads `sqlite-vec`.
2. Phase 1: ship the auth slice end-to-end (register, login, logout, protected route). Until this is solid, everything else is built on sand.
3. Then Phase 2 schema in one go, so we never have to backfill columns.

After that, the per-feature phases (3–8) can be done in any order — they're vertical slices.
