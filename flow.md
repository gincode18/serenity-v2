# Serenity v2 — How It All Works

A complete walkthrough of the data flow, from a request hitting the server to bytes streaming back. Read this when you've been away from the code and want the full mental model in one sitting.

> TL;DR — one Next.js process talks to one SQLite file (`data/serenity.db`) on disk, and reaches out to Gemini + Google Maps/CSE + YouTube over HTTPS when it needs to be smart. No Flask, no Python, no Supabase, no Docker for ML. The whole "AI brain" of the app lives in [`lib/ai/`](lib/ai/), and the data layer lives in [`lib/db/`](lib/db/).

---

## 1. The stack at a glance

```
                    ┌──────────────────────────────────────────────┐
                    │             Your browser (Next 16 RSC)       │
                    └──────────────┬───────────────────────────────┘
                                   │  HTTPS via Cloudflare tunnel
                                   ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│  Next.js 16 (one Node process, runs on a Pi)                                 │
│                                                                              │
│   ┌──────────────┐    ┌──────────────────┐    ┌────────────────────────┐     │
│   │ proxy.ts     │ →  │  app/api/* &     │ →  │  lib/db/queries/*      │     │
│   │ (auth gate)  │    │  app/(protected) │    │  (Drizzle ORM)         │     │
│   └──────────────┘    └─────────┬────────┘    └──────────┬─────────────┘     │
│                                 │                        │                   │
│                                 ▼                        ▼                   │
│                       ┌──────────────────┐    ┌──────────────────────┐       │
│                       │ lib/ai/*         │    │ better-sqlite3 +     │       │
│                       │ (Gemini, songs,  │    │ sqlite-vec extension │       │
│                       │  places, etc.)   │    │ (WAL mode)           │       │
│                       └────────┬─────────┘    └──────────┬───────────┘       │
└────────────────────────────────┼─────────────────────────┼───────────────────┘
                                 │ HTTPS                   │
                                 ▼                         ▼
                    ┌──────────────────────┐    ┌────────────────────┐
                    │ Gemini API           │    │ data/serenity.db   │
                    │ - 2.5-flash          │    │ (single file)      │
                    │ - 2.5-flash-lite     │    │                    │
                    │ - embedding-001      │    │ + journal_         │
                    │ Google Places        │    │   embeddings vec0  │
                    │ Google CSE           │    │   virtual table    │
                    │ YouTube Data API     │    │                    │
                    └──────────────────────┘    └────────────────────┘
```

**Key files / folders to know:**
- [`proxy.ts`](proxy.ts) — Next.js 16's renamed middleware. Runs on every request, gates protected routes.
- [`app/(protected)/`](app/(protected)) — pages that require a session. Layout calls `requireSession()` server-side.
- [`app/api/`](app/api) — all server endpoints. Route handlers, mostly straight DB CRUD; one of them (`/api/chat`) streams.
- [`lib/auth/`](lib/auth) — JWT (jose), bcrypt password hashing, cookie helpers, DAL (`getSession`, `requireSession`).
- [`lib/db/client.ts`](lib/db/client.ts) — boots better-sqlite3, loads sqlite-vec extension, exports the Drizzle `db` and raw `sqliteConn`.
- [`lib/db/schema.ts`](lib/db/schema.ts) — every table.
- [`lib/db/queries/`](lib/db/queries) — one file per domain (`journals`, `chats`, `activities`, …). All DB reads/writes funnel through here so every query enforces `WHERE user_id = ?`.
- [`lib/ai/`](lib/ai) — the AI layer. Gemini wrappers, song picker, places, articles, journal processor, chat context builder.

---

## 2. Authentication & route protection

```
Browser  ─POST /api/auth/login {email, password}─►  app/api/auth/login/route.ts
                                                          │
                                                          ▼
                                                   lib/auth/password.ts
                                                   bcrypt.compare(plain, hash)
                                                          │
                                                          ▼
                                                   lib/auth/session.ts
                                                   - encrypt JWT (jose, HS256)
                                                   - cookies().set('session', token,
                                                       httpOnly+secure+lax, 7-day TTL)
                                                          │
                                                          ▼
                                                   Response: 200 {user}
                                                   + Set-Cookie: session=…
```

Every subsequent request:

```
Browser ─GET /dashboard─►  proxy.ts
                              │
                              ▼
                       req.cookies.get('session') → decrypt() via jose
                              │
                ┌─────────────┴─────────────┐
                │                           │
        no session?               valid session?
                │                           │
                ▼                           ▼
       307 → /login?next=…       NextResponse.next()
                                            │
                                            ▼
                                 app/(protected)/layout.tsx
                                 → requireSession() (DAL, React.cache)
                                            │
                                            ▼
                                  Server renders page with session.userId
```

The same `getSession()` / `requireSession()` is used inside API route handlers — so every `/api/*` call double-checks the cookie, not just the page-level proxy.

**Allowlist gate**: `/api/auth/register` reads `ALLOWED_EMAILS` from env. Non-listed emails get a 403. Phase 1 decision — keeps the public Cloudflare URL from becoming an open-signup form.

---

## 3. Journal creation — the big AI pipeline 🧠

This is the core "intelligence" of the app. When you save a journal entry, **eight things happen in parallel** to enrich it.

```
                                  USER WRITES JOURNAL
                                          │
                                          ▼
              POST /api/journal  {title, content, location?}
                                          │
                                          ▼
              ┌───────────────────────────────────────────────┐
              │  app/api/journal/route.ts                     │
              │   1. validate (zod)                           │
              │   2. createJournal({userId, …,                │
              │                     isProcessing: true})      │
              │   3. processJournalLocally(id, userId).catch  │
              │      ◄── FIRE-AND-FORGET, returns immediately │
              │   4. return 200 {…, status: "processing"}     │
              └───────────────────────────────────────────────┘
                                          │
                                          ▼   (browser polls every 3s)
              ┌───────────────────────────────────────────────┐
              │  lib/ai/process-journal.ts                    │
              │                                               │
              │  STEP 1 (parallel) — Gemini text understanding│
              │  ┌──────────┐ ┌──────────┐ ┌────────┐ ┌─────┐ │
              │  │ summary  │ │moodTags  │ │keywords│ │tags │ │
              │  │ (flash)  │ │(flash,   │ │(flash) │ │(flsh│ │
              │  │          │ │ vocab-   │ │        │ │)    │ │
              │  │          │ │ constrnd)│ │        │ │     │ │
              │  └──────────┘ └──────────┘ └────────┘ └─────┘ │
              │                                               │
              │  STEP 2 (parallel) — enrichment, depends on 1 │
              │  ┌──────────┐ ┌──────────┐ ┌────────────────┐ │
              │  │ song     │ │ places   │ │ articles       │ │
              │  │ (Gemini  │ │ (Google  │ │ (Google CSE)   │ │
              │  │  flash-  │ │  Places  │ │                │ │
              │  │  lite →  │ │  via     │ │                │ │
              │  │  YouTube │ │  keywds) │ │                │ │
              │  │  API)    │ │          │ │                │ │
              │  └──────────┘ └──────────┘ └────────────────┘ │
              │                                               │
              │  STEP 3 — local                               │
              │  sentences = content.split(/[.!?]+/)          │
              │                                               │
              │  STEP 4 — write back to journals row,         │
              │           set isProcessing=false              │
              │                                               │
              │  STEP 5 — generateJournalEmbedding (768-dim)  │
              │           → INSERT into journal_embeddings    │
              │             (sqlite-vec vec0 virtual table)   │
              └───────────────────────────────────────────────┘
```

### What each Step-1 helper actually does

All four live in [`lib/ai/gemini.ts`](lib/ai/gemini.ts) and call `gemini-2.5-flash`:

| Function | Prompt asks Gemini for | Returns |
|---|---|---|
| `generateSummary(content)` | A 1-2 sentence first-person summary | `string` |
| `generateMoodTags(content)` | 2-4 mood labels **strictly from `MOOD_VOCAB`** ([18-mood enum](lib/ai/mood-vocab.ts)) | `Mood[]` filtered via `filterToVocab()` |
| `generateKeywords(content)` | 3-7 single-word lowercase keywords | `string[]` |
| `generateTags(content)` | 3-5 thematic tags (higher-level than keywords) | `string[]` |

**Why the constrained mood vocab matters**: cross-entry mood similarity is used in chat-context ("you've been mostly anxious + tired this week") and will be used in Phase 7 connections matching. Free-form Gemini drifts between `anxious`/`worried`/`tense` for the same feeling. Pinning the vocab to 18 labels makes counts reliable.

### What each Step-2 enricher does

#### 🎵 Song recommendation — [`lib/ai/song-recommendation.ts`](lib/ai/song-recommendation.ts) (hybrid pattern)

```
moods[0] + content snippet
        │
        ▼
gemini-2.5-flash-lite ← "given mood=[peaceful,grateful] and snippet=…
                         write ONE 4-8 word YouTube music query"
        │
        ▼  e.g. "morning piano cafe focus"
        │
        ▼
YouTube Data API v3 search ─►  videoCategoryId=10 (Music), maxResults=5
        │
        ▼
first item → "https://www.youtube.com/watch?v={id}"

(if anything fails: fall back to lib/ai/song-fallback.ts — a curated
 mood → URL pool, e.g. anxious → calming piano tracks)
```

This is the "Phase D — hybrid" approach we settled on: Gemini understands the mood + context to write a focused query, YouTube does what it's best at (ranking music for a query). Replaces the old Flask backend's KMeans clustering of 114k Spotify tracks.

#### 📍 Nearby places — [`lib/ai/places.ts`](lib/ai/places.ts)

```
keywords + location → geocode(location) → "lat,lng"
                                                │
                                                ▼
for each keyword:
  pickPlaceType(keyword)  // "cafe" → "cafe", "reading" → "library"
                                                │
                                                ▼
  Google Places Nearby Search w/ type or keyword
                                                │
                                                ▼
  collect top 3 per keyword, dedupe by name,
  sort by (rating desc, user_ratings_total desc),
  cap at limit (default 10)
```

The `KEYWORD_TO_PLACE_TYPE` mapping inside this file is the ported version of the old Flask's `place_type_mapping` dict — 13 buckets like `{ park: ["nature","outdoors","park","trail"] }`.

#### 📰 Latest articles — [`lib/ai/articles.ts`](lib/ai/articles.ts)

```
keywords (filtered) → join top 6 → Google CSE API
                                          │
                                          ▼
                                items[] → {title, link, snippet}
                                          │
                                          ▼
                                first 5
```

Simpler than the old Flask code because we **skip the sentence-transformers reranking step** — CSE's native ranking is already good, and we'd rather spend Gemini embedding budget on journal similarity.

#### 📚 Sentences (Step 3)

Pure local — `content.split(/[.!?]+/).filter(Boolean)`. No model call.

### Step 5: the embedding (this is the RAG storage)

After all the text fields are written back to the `journals` row, we make one more Gemini call:

```
generateJournalEmbedding({title, content, summary, moodTags, keywords, song, tags})
  ▼
formats everything into a single text block (so similar journals on
 different surface text but similar mood/theme still cluster together)
  ▼
Gemini gemini-embedding-001 with outputDimensionality=768
  ▼
Float32Array[768]
  ▼
INSERT INTO journal_embeddings (journal_id, embedding) VALUES (?, ?)
  (vec0 virtual table; binary blob of the float32 buffer)
```

The `journal_embeddings` table is **a virtual table provided by the sqlite-vec extension**. It supports `vec_distance_cosine(embedding, ?)` for similarity queries. This is the storage layer of our RAG.

### What the user sees

POST returns immediately (~50ms) with `isProcessing: true`. The browser keeps polling `GET /api/journal/[id]` every 3 seconds. Total enrichment time:
- Step 1 alone: ~3-4s (4 parallel Gemini calls)
- Step 2: another ~5-8s (Gemini query + 3 external HTTP fan-outs)
- Step 5: ~1-2s

So total ~10-15s from save to fully enriched. The journal-detail page shows a "processing" banner during this window.

---

## 4. RAG: how the chat uses your journals + memory

This is where it gets fun. **RAG = Retrieval-Augmented Generation** — before asking Gemini to reply, we retrieve relevant info about the user and stuff it into the prompt.

### What gets retrieved every chat turn

```
                              USER TYPES: "had a rough day with my sister"
                                          │
                                          ▼
                        POST /api/chat  {chatId?, message}
                                          │
                                          ▼
              ┌─────────────────────────────────────────────────┐
              │  app/api/chat/route.ts                          │
              │   1. validate, resolve chatId (create or touch) │
              │   2. appendMessage(chatId, 'user', message)     │
              │      ◄── saved IMMEDIATELY so even if Gemini    │
              │          fails the user msg isn't lost          │
              │   3. recentMessagesForChat(chatId, 21) prior    │
              │   4. streamChatReply(...)                       │
              └────────────────────┬────────────────────────────┘
                                   │
                                   ▼
              ┌─────────────────────────────────────────────────┐
              │  lib/ai/chat-stream.ts → streamChatReply()      │
              │                                                 │
              │  ╭─── buildChatContext(userId, message) ──╮     │
              │  │  4 parallel queries:                   │     │
              │  │  ┌──────────────────────────────────┐  │     │
              │  │  │ A) fetchRecentMoods(userId, 14d) │  │     │
              │  │  │    → top 5 moods from last 2wks  │  │     │
              │  │  └──────────────────────────────────┘  │     │
              │  │  ┌──────────────────────────────────┐  │     │
              │  │  │ B) fetchRelevantJournals(...) ❗  │  │     │
              │  │  │    ↓                              │  │     │
              │  │  │  generate embedding of user msg   │  │     │
              │  │  │    ↓                              │  │     │
              │  │  │  matchJournals(): SQL query       │  │     │
              │  │  │   SELECT j.*, vec_distance_cosine │  │     │
              │  │  │   FROM journal_embeddings e       │  │     │
              │  │  │   JOIN journals j ON e.journal_id │  │     │
              │  │  │   WHERE j.user_id = ?             │  │     │
              │  │  │   ORDER BY distance ASC LIMIT 3   │  │     │
              │  │  │    ↓                              │  │     │
              │  │  │  THIS IS THE RAG RETRIEVAL STEP   │  │     │
              │  │  └──────────────────────────────────┘  │     │
              │  │  ┌──────────────────────────────────┐  │     │
              │  │  │ C) listActivities() → catalog    │  │     │
              │  │  └──────────────────────────────────┘  │     │
              │  │  ┌──────────────────────────────────┐  │     │
              │  │  │ D) fetchUserContext(userId, msg) │  │     │
              │  │  │    token-overlap score on every  │  │     │
              │  │  │    user_context row              │  │     │
              │  │  └──────────────────────────────────┘  │     │
              │  ╰────────────────────────────────────────╯     │
              │                  │                              │
              │                  ▼                              │
              │  formatChatContext() builds the text block:     │
              │   ─────────────────────────────────────────     │
              │   Things I want you to remember about me:       │
              │   - Lisa (person) — sister, pediatrician NYC    │
              │   - marathon training (goal) — first half in Oct│
              │                                                 │
              │   Recent moods (last 14 days): anxious, calm,…  │
              │                                                 │
              │   Relevant past journal entries:                │
              │   - Mon Apr 12 "Sister visit weekend" [grateful]│
              │     ::summary…                                  │
              │                                                 │
              │   Available wellness activities:                │
              │   - Meditation (mental, ~15m, good for: anxious)│
              │   …                                             │
              │   ─────────────────────────────────────────     │
              │                  │                              │
              │                  ▼                              │
              │  buildHistory() prepends two synthetic turns:   │
              │   1. user: "Context about me (silently use…)"   │
              │   2. model: "Got it. I'll keep that in mind."   │
              │  then appends real prior chat messages.         │
              │                  │                              │
              │                  ▼                              │
              │  model.startChat({                              │
              │    history,                                     │
              │    systemInstruction: SYSTEM_PROMPT  ← chat-    │
              │  })                                  prompt.ts  │
              │  → chat.sendMessageStream(userMessage)          │
              │                  │                              │
              │                  ▼                              │
              │  ReadableStream wraps Gemini's chunks:          │
              │   data: {"chatId":"…"}\n\n          ← 1st frame │
              │   data: {"text":"Hey, I'm sorry"}\n\n  carries  │
              │   data: {"text":" to hear that…"}\n\n  the new  │
              │   …                                      chatId │
              │   data: [DONE]\n\n                              │
              │                                                 │
              │  On stream close:                               │
              │    appendMessage(chatId, 'assistant', full)     │
              │    touchChatUpdatedAt(chatId)                   │
              └─────────────────────────────────────────────────┘
                                   │
                                   ▼ SSE response
              ┌─────────────────────────────────────────────────┐
              │  components/chat/chat-view.tsx                  │
              │   - reads body as a stream                      │
              │   - parses "data: {…}\n\n" frames               │
              │   - first {chatId} → window.history.replaceState│
              │     (so reloading lands you on /chat/[id])      │
              │   - each {text} → append to streaming buffer    │
              │   - [DONE] → commit to messages list, router    │
              │     .refresh() so chat-list updates             │
              └─────────────────────────────────────────────────┘
```

### Why this RAG actually helps

Without retrieval, the model only sees: "user said: had a rough day with my sister".

With retrieval, it sees the same message *plus*:
- The user has a sister named Lisa who lives in NYC (from user_context)
- The user has been mostly `anxious` and `stressed` lately (from recent moods)
- A journal entry from 3 weeks ago tagged `frustrated`, `family` titled "Sister visit weekend" with summary "Lisa visited and we argued about…" (from vector search)
- A list of wellness activities the assistant can suggest

So the model can say something like:
> "Sister stuff again with Lisa? I remember last month you wrote about feeling stuck after her visit. Want to walk through what happened today, or would a short meditation help first?"

That's the difference between a chatbot and "your trusted friend who actually remembers".

### The retrieval threshold

`matchJournals` returns rows where similarity > `matchThreshold` (default 0.5 — but the date-boost branch can override this). Cosine similarity > 0.5 in a 768-dim semantic space is a fairly loose threshold; we typically get 0-3 relevant journals per query.

---

## 5. Activities, dashboard, profile (the simpler stuff)

### Activities flow

```
/api/activities GET  ─►  listActivities(category?) ─► catalog rows

/api/recommended-activities ?mood_tags=["anxious","stressed"]
        │
        ▼
  getRecommendedActivities(moods):
   pull catalog → for each activity:
     overlap = | activity.recommendedMoods ∩ currentMoods |
     score = overlap / max(|recMoods|, |currentMoods|)
   keep score>0, sort desc, top 5

/api/user-activities POST {activity_id, status:'planned', planned_at}
                          → row in user_activities
                  PATCH on /[id] sets status='completed', completed_at, rating
```

The page combines these: server-component fetches both the catalog (filtered by `?category=…` URL param) and the user's planned list, then renders cards + "Plan it" buttons. The Plan/Complete buttons are client components that hit the API and call `router.refresh()`.

### Dashboard flow

```
/api/dashboard-insights?daysBack=30  ─►  getDashboardInsights(userId, days)
                                                    │
                                                    ▼
  pull all journals in window  +  completed user_activities in window
                                                    │
                                                    ▼
  bucket each into ISO-week-Monday (computed in JS, no SQL date math)
                                                    │
                                                    ▼
  aggregate Maps for: weekly journal count, mood freq, keyword freq,
                       weekly completed activities, avg difficulty,
                       activity-type counts, overall top-5 moods
                                                    │
                                                    ▼
  return JSON shaped like the old plpgsql function did
                                                    │
                                                    ▼
  dashboard/page.tsx renders Recharts area + pie + bar charts
```

The plpgsql `get_dashboard_insights` used `DATE_TRUNC('week')`, `unnest()`, `jsonb_object_agg` — none of which SQLite has. So we just pull raw rows and aggregate in TS. Volume per user is tiny (one user × 30-90 days), so this is fine.

### Profile + memory flow

```
/api/user-profile GET  → getUserProfile(userId) → row or null
                  PUT  → upsertUserProfile() with zod-validated body

/api/user-context GET  → listUserContext(userId, ?q) → all rows
                                  ↑
                                  LIKE search across entity_name / type /
                                  information JSON when ?q= is provided

                  POST → createUserContext({entity_name, entity_type,
                                            information:{notes}, …})
                  /[id] GET/PUT/DELETE — same shape, owner-scoped
```

The profile page is a server component that fetches both, hands off to:
- `<ProfileForm>` — display name, bio, interests, picture URL, 4 privacy toggles
- `<ContextEntries>` — list of memory rows + dialog for add/edit

When the chat context builder runs, it pulls user_context entries scored by token-overlap with the message (so "had a rough day with my sister" surfaces the "Lisa (person)" entry). This is **separate** from the vector-search step — it's a cheap string-match for explicitly-curated memory, not semantic search.

---

## 6. What each `lib/ai/*` module does (cheat sheet)

| File | One-line job |
|---|---|
| [`gemini.ts`](lib/ai/gemini.ts) | Single source for Gemini model instances + the 4 small Step-1 helpers (`generateSummary`, `generateMoodTags`, `generateKeywords`, `generateTags`) + the embedding helper |
| [`mood-vocab.ts`](lib/ai/mood-vocab.ts) | 18-emotion fixed enum, `filterToVocab()` to strip Gemini's drift |
| [`process-journal.ts`](lib/ai/process-journal.ts) | Orchestrates the whole journal-enrichment pipeline (Steps 1-5 above) |
| [`song-recommendation.ts`](lib/ai/song-recommendation.ts) | Hybrid: `flash-lite` writes a YouTube query → YouTube Data API returns top music video |
| [`song-fallback.ts`](lib/ai/song-fallback.ts) | Hand-curated mood→YouTube map. Used if YouTube API isn't configured or fails |
| [`youtube.ts`](lib/ai/youtube.ts) | Thin wrapper around YouTube Data API v3 search.list |
| [`places.ts`](lib/ai/places.ts) | Geocode + Google Places Nearby Search + the `KEYWORD_TO_PLACE_TYPE` mapping |
| [`articles.ts`](lib/ai/articles.ts) | Google Custom Search wrapper. Returns top-N {title, link, snippet} |
| [`chat-context.ts`](lib/ai/chat-context.ts) | Builds RAG context: recent moods + vector-similar journals + activities + user_context. Formats it into the text block sent to Gemini |
| [`chat-stream.ts`](lib/ai/chat-stream.ts) | Wraps Gemini's streaming response in an SSE-encoded `ReadableStream`; persists user + assistant messages |
| [`chat-prompt.ts`](lib/ai/chat-prompt.ts) | The system prompt — "you are the user's trusted friend, use context naturally, keep replies short" |

---

## 7. What got removed vs. the old project

| Old project | v2 |
|---|---|
| Supabase Auth / Postgres / RLS | SQLite + Drizzle + custom JWT (jose) + per-route `WHERE user_id = ?` |
| pgvector + ivfflat | sqlite-vec + vec0 virtual table |
| Flask + uvicorn (separate service) | **Gone.** Same jobs done in-process by [`lib/ai/`](lib/ai) |
| HuggingFace BERT (32-label mood) | Gemini-2.5-flash with constrained 18-mood enum |
| spaCy + TextRank summarization | Gemini-2.5-flash summary |
| spaCy POS keyword extraction | Gemini-2.5-flash keywords |
| sentence-transformers article reranking | Skipped (Google CSE's native ranking is fine) |
| KMeans on 114k-track Spotify CSV | Gemini-flash-lite writes a query → YouTube Data API |
| `python-telegram-bot` daemon | (Phase 8 — will be a Next.js webhook route) |
| AWS Polly / Transcribe | Dropped (you decided in Phase 1) |
| `@google/generative-ai` directly used everywhere | Centralized in `lib/ai/gemini.ts` |
| 20+ plpgsql functions on Supabase | TypeScript modules under `lib/db/queries/` |
| Plain `middleware.ts` | Renamed to `proxy.ts` (Next 16 change) |
| `cookies()` synchronous | `cookies()` is now `async` (Next 16 change) — all awaits added |

**One file at a time can re-enable Flask**: the [`/api/journal/webhook`](app/api/journal/webhook/route.ts) route still exists. If you ever want the old BERT model's nuance back, set `FLASK_API_URL` in env and journal POSTs hand off to it; the webhook persists the result with the same shape. Cost is nothing to keep around.

---

## 8. Mental model in one sentence

> Every journal you write becomes a **structured row** + a **768-dim vector**. Every chat message is answered by Gemini, **augmented with the user's most semantically-similar past journals + recent mood snapshot + curated memory entries + activity catalog**. That's the whole show.

When debugging anything in the AI layer, the question is almost always: *what context was assembled for that prompt?* — log the output of `formatChatContext()` or `buildChatContext()` and you'll see exactly what the model saw.
