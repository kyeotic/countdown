# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single countdown page on Cloudflare Pages (countdown.kye.dev) with a login-protected config page at `/admin`. Plain JS, no framework, **no build step**: `public/` is deployed as is, alongside Pages Functions in `functions/` that import shared code from `lib/`. The README explains the user-facing behavior in detail; read it before changing config fields, auth, or infra.

## Commands

Run `npm install` once (wrangler + prettier). Commands use `just`:

```sh
just dev     # wrangler pages dev on http://localhost:3000, local KV, /admin with no login (LOCAL_DEV=1)
just deploy  # wrangler pages deploy public --project-name countdown --branch main
just infra   # terraform in infra/ (needs AWS creds + CLOUDFLARE_API_TOKEN, optionally from .env)
npx prettier --write .   # formatting: single quotes, no semicolons, trailing commas
```

There are no tests or lint scripts. Verify changes with `just dev`. `just deploy` and `just infra` act on production; don't run them unless asked.

## Architecture

**Config layering.** `public/config.js` sets `window.COUNTDOWN` (the defaults). `public/index.html` then loads `/api/config` (`functions/api/config.js`), which returns a script that `Object.assign`s the saved config from KV over those defaults. The countdown page reads only `window.COUNTDOWN`. `/admin` always saves every field, so edits to `config.js` defaults are hidden while a saved config exists.

**KV namespace `CONFIG`** holds two kinds of keys (both defined in `lib/config.js`):
- `config`: the saved config JSON.
- `background:<version>`: uploaded images (with `{ type }` metadata), served publicly by `functions/api/background.js` at `/api/background?v=<version>` with immutable caching. Every upload gets a new version; saving or resetting the config deletes all uploads it doesn't point at.

**`lib/config.js` is the single source of truth for the config shape**: `CONFIG_VERSION`, `MIGRATIONS`, `validateConfig` (whitelists fields and normalizes; the PUT handler stores only its output), and `readConfig` (migrates on every read; returns null for a newer/unmigratable version, so the page falls back to defaults). To add, rename or drop a field: bump `CONFIG_VERSION`, add a migration from the previous version, update `validateConfig`, and update the form in `public/admin/index.html` (`show()` and the submit handler). Also update `public/config.js` and the README field list if it's a default.

`timeZone` is admin-only: it records which IANA zone the admin picked so the form can restore it. The countdown itself uses only the offset baked into `target` (no offset = viewer's local time).

**Auth for `/admin`.** Cloudflare Access (Terraform in `infra/admin.tf`) only guards the custom domain, not `*.pages.dev`, so `functions/admin/_middleware.js` independently verifies the Access JWT on every `/admin` request via `lib/access.js` (RS256 against the team's certs, issuer, `ACCESS_AUD`, expiry). It also forces `Cache-Control: private, no-store`. `LOCAL_DEV=1` bypasses the check only for localhost hostnames. Keep both layers; don't rely on Access alone.

**Infra → wrangler.toml.** `infra/deploy` runs Terraform (state in S3) and then rewrites the KV namespace id, `ACCESS_AUD` and `ACCESS_TEAM_DOMAIN` in `wrangler.toml` with `sed`, so keep those lines' format (`id = "..."`, `ACCESS_AUD = "..."`) intact. These values aren't secrets and are committed. `just deploy` refuses to run while `wrangler.toml` still contains `run-just-infra` placeholders.
