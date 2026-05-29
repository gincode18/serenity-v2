# Deploying Serenity v2 on a Raspberry Pi

A practical runbook for getting Serenity running on a Pi behind a Cloudflare Tunnel. Adapt freely for any other Linux box — the steps are identical except for the build target.

> **Quick mental model**: one Docker container, listening on host port `3002`, persisting one SQLite file at `./data/serenity.db`, with all secrets in `.env.local` on the host. Cloudflare Tunnel routes your public hostname to `127.0.0.1:3002`.

---

## 1. Prerequisites on the Pi

```bash
# Docker (one-shot install script from Docker)
curl -fsSL https://get.docker.com | sudo sh

# Let your user run docker without sudo (then log out + back in)
sudo usermod -aG docker $USER

# Confirm
docker version
docker compose version
```

**Disk**: Strongly recommend running off an SSD over USB3 rather than the SD card. SQLite + WAL is fine on either, but SD-card wear is real over time. Mount the SSD wherever you keep your repos.

**Memory**: Pi 4 / 5 with 4 GB+ is comfortable. The first build is heaviest because `better-sqlite3` compiles native code; allow ~10 minutes the first time.

---

## 2. Get the code onto the Pi

```bash
cd ~/projects   # or wherever you keep things
git clone <your-repo-url> serenity-v2
cd serenity-v2/serenity-v2-ui
```

---

## 3. Create `.env.local`

Compose loads `.env.local` at runtime. Copy the example and fill in real values:

```bash
cp .env.example .env.local
nano .env.local
```

Keys you actually need to set:

| Key | Notes |
|---|---|
| `JWT_SECRET` | **Generate fresh for prod.** `openssl rand -base64 32` |
| `ALLOWED_EMAILS` | Comma-separated list of emails allowed to register. Lowercased. |
| `GEMINI_API_KEY` | From [Google AI Studio](https://aistudio.google.com/apikey) |
| `YOUTUBE_API_KEY` | Same Google Cloud project, enable YouTube Data API v3 |
| `GOOGLE_PLACES_API_KEY` | Enable Places API in your Google Cloud project |
| `GOOGLE_CSE_API_KEY` + `GOOGLE_CSE_ID` | Programmable Search Engine — create one at [cse.google.com](https://cse.google.com) |
| `DATABASE_PATH` | Leave as `./data/serenity.db` (the Dockerfile maps this to `/app/data/serenity.db` inside the container) |
| `FLASK_API_URL` | Leave empty unless you're running the old Python backend in parallel |

**Don't commit `.env.local`.** It's already in `.gitignore`.

---

## 4. First build + start

```bash
docker compose up -d --build
```

Watch the build:

```bash
docker compose logs -f
```

The first build compiles `better-sqlite3` for ARM64 — expect 5–10 minutes on a Pi 4. Subsequent builds are cached.

After it's up, hit `http://<pi-ip>:3002` from another machine on your LAN to confirm. You should see the landing page.

---

## 5. Cloudflare Tunnel

Assuming you've already installed `cloudflared` and created a tunnel:

```yaml
# ~/.cloudflared/config.yml
tunnel: <your-tunnel-uuid>
credentials-file: /home/<you>/.cloudflared/<uuid>.json

ingress:
  - hostname: serenity.example.com
    service: http://127.0.0.1:3002
  - service: http_status:404
```

Then:

```bash
cloudflared tunnel route dns <tunnel-name> serenity.example.com
sudo systemctl restart cloudflared
```

Visit `https://serenity.example.com`. Register the first user (must be on `ALLOWED_EMAILS`). You're live.

---

## 6. Day-to-day operations

| Task | Command |
|---|---|
| Tail logs | `docker compose logs -f` |
| Restart | `docker compose restart` |
| Stop | `docker compose down` |
| Shell into container | `docker compose exec serenity sh` |
| Pull latest code + rebuild | `git pull && docker compose up -d --build` |
| See container health | `docker compose ps` |
| Wipe & rebuild from scratch | `docker compose down && docker compose up -d --build --force-recreate` |

---

## 7. Backups

The whole app's state is **one SQLite file** at `./data/serenity.db` on the host.

### Cold backup (app stopped)

```bash
docker compose down
cp data/serenity.db backups/serenity-$(date +%F).db
docker compose up -d
```

### Hot backup (app running — recommended)

Use the SQLite CLI's `.backup` to get a consistent snapshot while writes continue:

```bash
mkdir -p backups
docker compose exec serenity sh -c \
  "sqlite3 /app/data/serenity.db \".backup '/app/data/snapshot.db'\""
mv data/snapshot.db backups/serenity-$(date +%F).db
```

Or skip Docker entirely if the WAL is checkpointed:

```bash
sqlite3 data/serenity.db ".backup 'backups/serenity-$(date +%F).db'"
```

### Off-Pi backup

Rsync to another box on a cron:

```bash
# Run from a remote machine
rsync -av pi:~/projects/serenity-v2/serenity-v2-ui/backups/ ./serenity-backups/
```

---

## 8. Restore

```bash
docker compose down
cp backups/serenity-2026-05-29.db data/serenity.db
# Also remove any stale WAL/SHM files from the prior session
rm -f data/serenity.db-wal data/serenity.db-shm
docker compose up -d
```

---

## 9. Migrations

Schema migrations live in [`lib/db/migrations/`](lib/db/migrations) and are applied **automatically at container startup** (the Dockerfile's `CMD` runs `pnpm db:migrate` before `pnpm start`).

To generate a new migration locally after changing [`lib/db/schema.ts`](lib/db/schema.ts):

```bash
pnpm db:generate
git add lib/db/migrations
git commit -m "schema: …"
# On the Pi: git pull && docker compose up -d --build
```

If a migration fails at startup, the container will exit and Docker (`restart: unless-stopped`) will loop-restart it — the same migration will keep failing. Check `docker compose logs serenity`, fix locally, push, rebuild. To stop the loop: `docker compose down`.

---

## 10. Cross-building from a Mac (optional)

If you'd rather not compile native code on the Pi:

```bash
# Once, on your Mac
docker buildx create --use --name pi-builder

# Build an ARM64 image and load it as a tar
docker buildx build \
  --platform linux/arm64 \
  -t serenity:local \
  -o type=docker,dest=serenity-arm64.tar \
  .

# Copy to Pi and load
scp serenity-arm64.tar pi:~
ssh pi 'docker load -i ~/serenity-arm64.tar'
```

Then on the Pi, edit `docker-compose.yml` to swap the `build:` block for `image: serenity:local` and `docker compose up -d`.

---

## 11. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "Module not found: better-sqlite3" at runtime | Image was built on a different arch than it's running on | Rebuild with the correct `--platform`, or build natively on the Pi |
| "no such module: vec0" in logs | sqlite-vec extension didn't load — likely the platform package isn't in node_modules for this arch | Rebuild image (`docker compose build --no-cache`) on the target Pi |
| Container restarts in a loop | Migration probably failing | `docker compose logs serenity` will show the error |
| `JWT_SECRET must be set and at least 32 chars` | `.env.local` not loaded by compose | Confirm file is in `serenity-v2-ui/` (not the parent) and re-run `docker compose up -d` |
| Cloudflare shows 502 | Container not listening on 3002 yet | `docker compose ps` to check health; logs to see what's happening |
| Pi runs out of memory during build | `better-sqlite3` compile is heavy on Pi 3 / Zero | Use the cross-build path in §10 instead |

---

## 12. What lives where on the Pi

```
~/projects/serenity-v2/serenity-v2-ui/
├── .env.local                  # secrets — never committed
├── docker-compose.yml          # compose config
├── Dockerfile                  # image build
├── data/
│   ├── serenity.db             # the only stateful file. back this up.
│   ├── serenity.db-wal         # SQLite write-ahead log
│   └── serenity.db-shm         # shared memory
├── backups/                    # snapshots (not in git)
└── …source files…
```

If you ever want to nuke and start over: `docker compose down && rm -rf data/* .next` and you're back to a blank slate.
