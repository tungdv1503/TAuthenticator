# TAuthenticator

Stateless 2FA TOTP Web UI & REST API, built with **TypeScript**, **React + Vite + Tailwind CSS**, and **Node.js + Fastify**.

- **Zero Database**: Computes RFC 6238 TOTP tokens purely in memory using Node.js native `crypto.createHmac`.
- **Privacy First**: Secrets and tokens are never written to logs or server storage. All OTP responses enforce `Cache-Control: no-store`.
- **Web UI vs. External API Separation**: Web UI works directly with **no API token** and enforces a strict **15-second per-IP anti-spam cooldown**; external integration endpoints (`/api/totp/*`, `/tok/*`) strictly require `API_TOKEN` with high throughput.
- **Bilingual & Mobile-Ready**: Full **Vietnamese / English** toggle (`VI | EN`) and responsive layout for phones and desktops.
- **Hardened Production Build**: Frontend production builds strip `console`/`debugger`, disable source maps, use hash-only asset names, and apply JavaScript obfuscation.
- **Docker Ready**: Multi-stage non-root Alpine image with read-only root filesystem, healthcheck, and zero-clutter automatic cleanup of old images.

## Project Structure

```text
TAuthenticator/
├── Dockerfile                # Multi-stage Node 22 Alpine image (non-root, labeled)
├── docker-compose.yml        # Production Compose config (read-only fs, healthcheck)
├── .dockerignore             # Excludes .env, .git, node_modules, dist from image
├── scripts/
│   └── deploy-docker.sh      # One-command build, replace & prune old images
├── backend/                  # Fastify + TypeScript stateless TOTP API
│   └── src/
│       ├── auth/             # Fail-closed API token auth + 15s Web UI cooldown
│       ├── totp/             # RFC 4648 Base32, RFC 6238 TOTP engine, otpauth:// parser
│       ├── routes/           # /api/health, /api/web/*, /tok/:secret, /api/totp/*
│       └── __tests__/        # RFC 6238 test vectors + API & auth integration tests
└── frontend/                 # React + Vite + Tailwind CSS v4 UI
    ├── scripts/              # Production JS obfuscation Vite plugin
    └── src/
        ├── i18n/             # Typed Vietnamese & English dictionaries
        ├── components/       # Generator, Local Vault, Verifier, REST API Playground
        └── hooks/            # Live TOTP polling + shared 15s Web UI cooldown
```

## Quick Start (Local Development)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure `.env`

```bash
cp .env.example .env
npm run token:generate
```

Paste the generated `tauth_...` token into `API_TOKEN=` inside `.env`.

### 3. Run in development mode (Web UI + API)

```bash
npm run dev
```

- Web UI: `http://localhost:5173` (proxies `/api` and `/tok` to the backend automatically)
- Backend API: `http://127.0.0.1:3001`

### 4. Production build & single-server start

```bash
npm run build
npm start
```

When `frontend/dist` exists, Fastify automatically serves both the obfuscated Web UI and REST API from `http://127.0.0.1:3001`.

### 5. Run tests & typecheck

```bash
npm test
npm run typecheck
```

## Docker Deployment (Server)

### How the Docker Build Works

- **Multi-stage build (`Dockerfile`):**
  1. `builder` stage (`node:22-alpine`): installs workspace dependencies, builds the frontend (with `sourcemap: false`, hash-only filenames, and JS obfuscation), and compiles backend TypeScript.
  2. `runner` stage (`node:22-alpine`): installs **only** backend production dependencies (`--omit=dev --workspace=@t-authenticator/backend`), copies `backend/dist` + `frontend/dist`, runs as non-root user `node`, and exposes port `3001` with a built-in `/api/health` `HEALTHCHECK`.
- **Container hardening (`docker-compose.yml`):**
  - Runs with `read_only: true` (stateless app needs no disk writes), `/tmp` mounted as `tmpfs`, `no-new-privileges:true`, and `restart: unless-stopped`.
  - `.env` is excluded by `.dockerignore` and injected only at runtime via `env_file: .env` — secrets are never baked into the image.
- **Image Overwrite & Zero-Clutter Cleanup:**
  - `docker-compose.yml` pins a single fixed image tag: `t-authenticator:latest`.
  - Both stages in `Dockerfile` carry `LABEL com.tauthenticator.app="t-authenticator"`.
  - When you rebuild, Docker moves `t-authenticator:latest` to the new build and turns the old build into a dangling `<none>:<none>` image. `scripts/deploy-docker.sh` immediately deletes those old dangling `t-authenticator` images (`--filter "label=com.tauthenticator.app=t-authenticator"`) and trims stale BuildKit cache older than 24h — leaving **only 1 active image** on disk without touching any other Docker projects on the server.

### Step-by-Step Server Setup

1. Clone the repository and create `.env`:

```bash
git clone https://github.com/tungdv1503/TAuthenticator.git
cd TAuthenticator
cp .env.example .env
```

2. Generate a 256-bit `API_TOKEN` on the server:

```bash
openssl rand -base64 32 | tr '+/' '-_' | tr -d '=' | sed 's/^/tauth_/'
```

3. Edit `.env` for production:

```env
PORT=3001
HOST=0.0.0.0
CORS_ORIGIN=https://your-domain.com
RATE_LIMIT_MAX=180
RATE_LIMIT_WINDOW_MS=60000
WEB_COOLDOWN_SECONDS=15
TRUST_PROXY=1
API_TOKEN=tauth_replace_with_generated_token
```

> **Important:** Set `TRUST_PROXY=1` when running behind Nginx, Caddy, Traefik, or Cloudflare so the 15-second per-IP Web UI cooldown tracks each visitor's real IP rather than the reverse proxy's internal IP.

4. First build & launch (recommended via deploy script):

```bash
chmod +x scripts/deploy-docker.sh
./scripts/deploy-docker.sh
```

5. Updating to a new version later (pulls latest code, overwrites `t-authenticator:latest`, recreates container, and removes old dangling images):

```bash
./scripts/deploy-docker.sh --pull
```

### Useful Docker Commands

```bash
# Check running container & health status
docker compose ps

# Follow live logs
docker compose logs -f

# Verify only 1 TAuthenticator image exists on disk
docker images t-authenticator

# Probe health endpoint
curl -s http://127.0.0.1:3001/api/health

# Manual rebuild + overwrite + scoped cleanup (without script)
docker compose up -d --build --force-recreate --remove-orphans
docker image prune -f --filter "label=com.tauthenticator.app=t-authenticator"
docker builder prune -f --filter "until=24h"

# Stop and remove container
docker compose down
```

### Optional Nginx Reverse Proxy Config

If you expose TAuthenticator behind Nginx with HTTPS, forward client IP headers and disable access logs on `/tok/` so secrets passed in URLs are never logged:

```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    location /tok/ {
        access_log off;
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## Access Model: Web UI vs. External API

- **Web UI (`/api/web/totp/batch`, `/api/web/totp/verify`)**: Requires **no API token** for users in the browser, but enforces a strict **15-second server-side cooldown per IP** (`WEB_COOLDOWN_SECONDS=15`) plus same-origin checks to block spam (`429 WEB_COOLDOWN`).
- **External Integration API (`/tok/*`, `/api/totp/*`, `/api/auth/verify`)**: Strictly requires a valid **`API_TOKEN`** (no 15-second web cooldown; standard high-throughput rate limit). Only `GET /api/health` is public.

Generate a new 256-bit random token anytime:

```bash
npm run token:generate
```

Send the token on every external API call using either header:
- `Authorization: Bearer <API_TOKEN>`
- `X-API-Key: <API_TOKEN>`

Requests without a valid token receive `401 Unauthorized`. If `API_TOKEN` is missing from the server environment, external endpoints fail closed with `503 Service Unavailable`.

## REST API Reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service health check and current server timestamp |
| `GET` | `/api/auth/verify` | Token | Verify that an API token is valid |
| `GET` | `/tok/:secret` | Token | Quick GET OTP generation (`?digits=6&period=30&algorithm=SHA1`) |
| `GET` | `/api/totp/:secret` | Token | RESTful alias for `/tok/:secret` |
| `POST` | `/api/totp/generate` | Token | Generate OTP from JSON body (`secret`, `uri`, or `input`) — keeps secrets out of URLs |
| `POST` | `/api/totp/batch` | Token | Generate up to 100 OTP codes in a single request with per-item error isolation |
| `POST` | `/api/totp/verify` | Token | Timing-safe OTP verification with configurable clock drift `window` (`0..5`) |
| `POST` | `/api/totp/parse` | Token | Validate and inspect an `otpauth://` URI or labeled secret |

### Examples

**Quick GET:**

```bash
curl -s "http://127.0.0.1:3001/tok/JBSWY3DPEHPK3PXP" \
  -H "Authorization: Bearer <YOUR_API_TOKEN>"
```

```json
{
  "token": "282760",
  "remaining": 14,
  "period": 30,
  "digits": 6,
  "algorithm": "SHA1",
  "expiresAt": 1735352520000,
  "serverTime": 1735352506123
}
```

**Recommended POST (avoids putting secrets in URLs/proxies):**

```bash
curl -s -X POST "http://127.0.0.1:3001/api/totp/generate" \
  -H "Authorization: Bearer <YOUR_API_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"secret":"JBSWY3DPEHPK3PXP","digits":6,"period":30,"algorithm":"SHA1"}'
```

**Batch Generation:**

```bash
curl -s -X POST "http://127.0.0.1:3001/api/totp/batch" \
  -H "X-API-Key: <YOUR_API_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"items":["GitHub | JBSWY3DPEHPK3PXP","otpauth://totp/Cloudflare:ops@northwind.dev?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"]}'
```

**Verify OTP Code:**

```bash
curl -s -X POST "http://127.0.0.1:3001/api/totp/verify" \
  -H "Authorization: Bearer <YOUR_API_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"secret":"JBSWY3DPEHPK3PXP","token":"282760","window":1}'
```

## Environment Variables

Copy `.env.example` to `.env` if you want to customize runtime settings:

- `API_TOKEN` (**required for external API**): Primary secret API token for external integrations
- `API_TOKENS` (optional): Comma-separated list of additional valid tokens for zero-downtime key rotation
- `WEB_COOLDOWN_SECONDS` (default `15`): Minimum seconds between requests from the Web UI per IP
- `TRUST_PROXY` (default `false`): Set `1` or `true` behind Nginx/Caddy/Cloudflare so per-IP rate limits use the real visitor IP
- `ALLOW_UNAUTHENTICATED` (default `false`): Set `true` only if intentionally disabling token checks locally
- `DISABLE_OBFUSCATION` (default `false`): Set `true` during `npm run build` only when debugging an unobfuscated production bundle locally
- `PORT` (default `3001`)
- `HOST` (default `127.0.0.1`; set `0.0.0.0` in Docker / external server deployments)
- `CORS_ORIGIN` (default `*` when unset; set to your HTTPS origin in production)
- `RATE_LIMIT_MAX` (default `180` requests per window for external API)
- `RATE_LIMIT_WINDOW_MS` (default `60000` ms)
