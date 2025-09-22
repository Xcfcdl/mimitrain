# Repository Guidelines

## Project Structure & Module Organization
- `src/app/` — Next.js App Router (`layout.tsx`, `page.tsx`, route files).
- `src/index.ts` — Cloudflare Worker entry (Hono + Zod).
- `public/` — Static assets.
- `migrations/` — Drizzle migrations (generated via `db:generate`).
- Config: `wrangler.toml`, `drizzle.config.ts`, `eslint.config.mjs`, `tsconfig.json`, `next.config.ts`.

Example layout:
```
src/
  app/
  index.ts
public/
migrations/
```

## Build, Test, and Development Commands
- `pnpm dev` — Run Worker locally with Wrangler.
- `pnpm build` — Dry‑run deploy to validate the Worker bundle.
- `pnpm deploy` — Deploy via Cloudflare Wrangler.
- DB: `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:studio`, `pnpm db:push`.
- Tests: not configured yet; see Testing Guidelines below.

## Coding Style & Naming Conventions
- Language: TypeScript (`strict: true`). Indentation: 2 spaces. Prefer named exports.
- React: components in `PascalCase`; App Router files follow Next patterns (`page.tsx`, `layout.tsx`).
- Imports: use `@/*` path alias (see `tsconfig.json`).
- Linting: ESLint via `eslint.config.mjs` extending `next/core-web-vitals` and `next/typescript`).

## Testing Guidelines
- Recommended: Vitest for unit (`*.test.ts` | `*.test.tsx`), Playwright for e2e.
- Focus on critical paths: auth, uploads, training progress.
- Example scripts to add later: `"test": "vitest"`, `"e2e": "playwright test"`.

## Commit & Pull Request Guidelines
- Use Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`.
- PRs must include: clear summary/intent, linked issues, screenshots or logs for UI/behavior changes, and migration notes (with rollout/rollback) if `migrations/` changed.

## Security & Configuration Tips
- Do not commit secrets. Manage `JWT_SECRET`, D1/R2 bindings via Cloudflare dashboard or env‑specific `wrangler.toml` sections.
- Verify `[[d1_databases]]` and `[[r2_buckets]]` bindings match deployed resources.
- Validate inputs with Zod and guard Worker routes (auth + role checks).

## Architecture Overview
- Frontend: Next.js App Router in `src/app`.
- Backend/API: Cloudflare Worker (`src/index.ts`) using Hono + Zod, D1 via Drizzle ORM, and R2 for storage.

