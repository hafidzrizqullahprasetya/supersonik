# CIVILION 1949

Official chant catalog, lyrics player, and admin CMS for CIVILION 1949 (Teknik Sipil dan Lingkungan UGM).

## Architecture

Monorepo managed with `pnpm` workspaces:

- `apps/web`: Next.js 16 (App Router) + React 19 + Tailwind CSS v4 (deployed on Vercel at `chant-civilion.vercel.app`)
- `apps/api`: Hono 4 + TypeScript + Drizzle ORM + PostgreSQL (deployed on Dokploy at `civilion-api.hafidz.ai.id`)
- `packages/shared`: Shared Zod v4 validation schemas, domain types, and media URL utilities

## Local Development

1. Copy `.env.example` to `.env` and fill in database credentials and a 32+ character `JWT_SECRET`.
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Run API and Web in parallel:
   ```bash
   pnpm dev
   ```

## Verification Commands

```bash
pnpm lint       # Biome v2 lint + format check
pnpm typecheck  # TypeScript check across all workspaces
pnpm test       # Vitest suites (shared + API security/routes)
pnpm build      # Production builds for shared, api, and web
```
