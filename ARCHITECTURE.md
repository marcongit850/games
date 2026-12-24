# Architecture: Walton Beaches Gone Wild

## Purpose

Original browser-based Three.js beach satire game inspired by the debate over Walton County's proposed beach ordinance changes. Players choose a role (Sheriff, Code Compliance, Lifeguard ATV, or Beachgoer) and navigate a procedurally populated beach scene.

## Domain & Worker

| Item | Value |
|------|-------|
| Primary domain | `waltongonewild.com` |
| www redirect | `www.waltongonewild.com` |
| Dev URL | `https://waltongonewild.352marc.workers.dev` |
| Cloudflare Worker name | `waltongonewild` |

Both `waltongonewild.com` and `www.waltongonewild.com` should be pointed at the Worker via Cloudflare DNS custom domains (Workers → Settings → Domains & Routes).

## Data & Asset Storage

All content is static: HTML, JavaScript, artwork (`.webp`), and audio (`.mp3`) files stored directly in `./walton-beaches-gone-wild/`. They are served by **Cloudflare Workers Static Assets** with no backend logic, no database, and no object storage.

- No D1
- No R2
- No KV

## Secrets

None. The game has no server-side logic, API keys, or authenticated endpoints.

## Crons

None.

## Deploy Method

```sh
npx wrangler deploy
```

**Auto-deploy from GitHub:** once the repository is connected to Cloudflare Workers Builds (Workers → Settings → Build), every push to `main` triggers a production deployment automatically.

## Repository Layout

```
/
├── wrangler.toml                   # Worker config (assets served from ./walton-beaches-gone-wild)
├── ARCHITECTURE.md                 # This file
└── walton-beaches-gone-wild/       # Game web root (served at /)
    ├── index.html
    ├── game.js
    ├── beach-life.js
    ├── beach-signs.js
    ├── music.js
    ├── about.js
    ├── three.module.min.js
    └── assets/                     # Images and audio
```

## Gotchas

- **Pure static game — no build step.** `npx wrangler deploy` reads `wrangler.toml` and uploads everything under `./walton-beaches-gone-wild` as-is.
- **`[assets].directory` points to `./walton-beaches-gone-wild`**, so the Worker serves `index.html` at `/`, `assets/logo.webp` at `/assets/logo.webp`, etc. The game itself uses only relative paths (`./assets/...`), so it works correctly both at the production root and when served locally from the subdirectory.
- **No `main` worker script.** The Worker is assets-only; Cloudflare's built-in asset handler serves all requests.
- **Custom domains** must be added manually in the Cloudflare dashboard after the first deploy; they are not configured in `wrangler.toml`.
