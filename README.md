# TAuthenticator

Stateless 2FA TOTP Web UI & REST API (similar to `2fa.live`), built with **TypeScript**, **React + Vite + Tailwind CSS**, and **Node.js + Fastify**.

- **Zero Database**: Computes RFC 6238 TOTP tokens purely in memory using Node.js native `crypto.createHmac`.
- **Privacy First**: Secrets are never written to logs or server storage. All OTP responses enforce `Cache-Control: no-store`.
- **2fa.live Compatible**: Drop-in support for `GET /tok/:secret` plus batch generation, `otpauth://` URI parsing, and timing-safe verification.
- **Browser-Only Vault**: Optionally bookmark frequently used secrets in `localStorage` with JSON export/import.

## Project Structure

```text
TAuthenticator/
├── backend/                  # Fastify + TypeScript stateless TOTP API
│   └── src/
│       ├── totp/             # RFC 4648 Base32, RFC 6238 TOTP engine, otpauth:// parser
│       ├── routes/           # /api/health, /tok/:secret, /api/totp/*
│       └── __tests__/        # RFC 6238 test vectors + API integration tests
└── frontend/                 # React + Vite + Tailwind CSS v4 UI
    └── src/
        ├── components/       # Generator, Local Vault, Verifier, REST API Playground
        └── hooks/            # Server-clock-synced live TOTP polling hook
```

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Run in development mode (Web UI + API)

```bash
npm run dev
```

- Web UI: `http://localhost:5173` (proxies `/api` and `/tok` to the backend automatically)
- Backend API: `http://127.0.0.1:3001`

### 3. Production build & single-server start

```bash
npm run build
npm start
```

When `frontend/dist` exists, Fastify automatically serves both the Web UI and REST API from `http://127.0.0.1:3001`.

### 4. Run tests & typecheck

```bash
npm test
npm run typecheck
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
| `GET` | `/tok/:secret` | Token | `2fa.live`-compatible OTP generation (`?digits=6&period=30&algorithm=SHA1`) |
| `GET` | `/api/totp/:secret` | Token | RESTful alias for `/tok/:secret` |
| `POST` | `/api/totp/generate` | Token | Generate OTP from JSON body (`secret`, `uri`, or `input`) — keeps secrets out of URLs |
| `POST` | `/api/totp/batch` | Token | Generate up to 100 OTP codes in a single request with per-item error isolation |
| `POST` | `/api/totp/verify` | Token | Timing-safe OTP verification with configurable clock drift `window` (`0..5`) |
| `POST` | `/api/totp/parse` | Token | Validate and inspect an `otpauth://` URI or labeled secret |

### Examples

**Quick GET (`2fa.live` compatible):**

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
- `ALLOW_UNAUTHENTICATED` (default `false`): Set `true` only if intentionally disabling token checks locally
- `PORT` (default `3001`)
- `HOST` (default `127.0.0.1`; set `0.0.0.0` to accept calls from other hosts/containers)
- `CORS_ORIGIN` (default `*` when unset; set to your frontend origin in production)
- `RATE_LIMIT_MAX` (default `180` requests per window)
- `RATE_LIMIT_WINDOW_MS` (default `60000` ms)
