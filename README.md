# Change Agent CMS Site Template

A [Payload CMS](https://payloadcms.com) site template for Forge: Next.js +
Payload + Postgres, deployed to Vercel as a serverless app (no dedicated Node
process). Clients edit content in the `/admin` dashboard; the Forge agent
builds pages and features around it.

## Stack

- Next.js 16 (App Router) — runs on Vercel's `nextjs` framework preset
- Payload 3 (`@payloadcms/db-postgres`) with a Neon-compatible Postgres database
- Media storage: the site's Vercel Blob store via OIDC (Workload Identity)
  when both `VERCEL` and `BLOB_STORE_ID` are set — local disk otherwise
- Rich text: Lexical editor

## Collections

- `pages` — title, slug, Lexical `content`, `publishedAt`; drafts + versions. Anonymous visitors read published pages only.
- `media` — uploads with `alt` text
- `users` — CMS admins

## Local development

```sh
cp .env.example .env   # fill DATABASE_URI + PAYLOAD_SECRET
npm install
npm run generate:types
npx payload migrate
npm run dev
```

- Site: http://localhost:3000
- Admin: http://localhost:3000/admin — the first visit shows Payload's
  create-first-user screen; whoever completes it owns the CMS.

## Forge integration notes

- The Vercel project is created with the `nextjs` framework preset and builds
  with `payload migrate && next build` semantics — migrations run before every
  build.
- `DATABASE_URL` / `DATABASE_URL_UNPOOLED` are wired by `forge_provision_database`.
- `BLOB_STORE_ID` (+ Vercel's OIDC token plumbing) is wired by `forge_enable_site_media`;
  the template ships a template-local Blob adapter that authenticates with Vercel
  Workload Identity (`src/lib/storage/vercelBlob.ts` — swap to the official plugin
  when payloadcms/payload#19303 ships).
- `GET /forge-health` (alias `GET /__forge_health`) is the preview health check.
- Content is edited through the CMS (Local API / REST / admin), never by
  hand-editing rendered HTML.
