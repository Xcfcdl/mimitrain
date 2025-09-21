# Repository Guidelines

## Project Structure & Module Organization
- App UI lives in `src/app` (Next.js App Router: `layout.tsx`, `page.tsx`).
- Global styles: `src/app/globals.css`; static assets: `public/`.
- Cloudflare Worker entry is configured as `src/index.ts` (update or add as needed).
- Database migrations output to `migrations/` (see `drizzle.config.ts`).
- Configs: `wrangler.toml`, `eslint.config.mjs`, `tsconfig.json`, `next.config.ts`.

Example layout:
```
src/
  app/            # Next.js app router
public/           # Static assets
migrations/       # Drizzle migrations (generated)
```

## Build, Test, and Development Commands
- `pnpm dev` → Run Cloudflare Worker locally (`wrangler dev`).
- `pnpm build` → Dry-run deploy (validates worker bundle).
- `pnpm deploy` → Deploy via Cloudflare Wrangler.
- DB utilities:
  - `pnpm db:generate` → Generate Drizzle migrations.
  - `pnpm db:migrate` → Apply D1 migrations.
  - `pnpm db:studio` / `pnpm db:push` → Inspect/push schema.

## Coding Style & Naming Conventions
- Language: TypeScript (`strict: true` in `tsconfig.json`).
- ESLint: extends `next/core-web-vitals` and `next/typescript` via `eslint.config.mjs`.
- Indentation: 2 spaces; prefer named exports.
- Paths: use `@/*` alias (see `tsconfig.json`).
- React: components `PascalCase`; files under App Router follow Next patterns (`page.tsx`, `layout.tsx`).

## Testing Guidelines
- No test runner is configured yet. Recommended setup:
  - Unit: Vitest (`*.test.ts` | `*.test.tsx`).
  - E2E: Playwright.
- Aim for critical-path coverage (auth, uploads, training progress).

## Commit & Pull Request Guidelines
- Use Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`.
- PRs must include:
  - Clear summary and intent; link related issues.
  - Screenshots or logs for UI/behavioral changes.
  - Migration notes if `migrations/` changed; rollout/rollback steps.

## Security & Configuration Tips
- Do not commit secrets. Manage `JWT_SECRET`, D1/R2 bindings in Cloudflare dashboard or environment-specific `wrangler.toml` sections.
- Verify `[[d1_databases]]` and `[[r2_buckets]]` bindings match deployed resources.
- Validate inputs with Zod and guard Worker routes (auth + role checks).

## Architecture Overview
- Frontend: Next.js App Router in `src/app`.
- Backend/API: Cloudflare Worker (Hono + Zod) targeting D1 (Drizzle ORM) and R2 for storage.
