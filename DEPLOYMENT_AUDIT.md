# Vercel + MongoDB Atlas Deployment Audit

## 1. Inspected Stack & Compatibility
- **Framework:** Next.js `16.2.9` (App Router + `proxy.ts`), React `19.2.4`, TypeScript `^5` ([package.json](package.json)). Compatible with Vercel Hobby.
- **Package Manager & Scripts:** `npm` (`package-lock.json` present). Scripts: `dev`, `build` (`next build`), `start` (`next start`), `lint` (`eslint`).
  - **Gap:** No `postinstall` script for `prisma generate`, no `"engines"` field pinning Node `>=20`, and `dotenv` (imported by [prisma.config.ts](prisma.config.ts)) is only a transitive dependency.
- **Database & Prisma:** Prisma `^6.19.3` with `provider = "mongodb"` ([prisma/schema.prisma](prisma/schema.prisma)), singleton client in [lib/db.ts](lib/db.ts). Compatible with MongoDB Atlas M0 and Vercel serverless functions. No schema changes needed.
- **Authentication:** `next-auth@5.0.0-beta.32` with `@auth/prisma-adapter`, JWT sessions, GitHub & Google OAuth ([auth.ts](auth.ts), [auth.config.ts](auth.config.ts)).
  - **Gap:** `trustHost: true` is missing in `auth.ts` (needed behind Vercel's proxy unless `AUTH_TRUST_HOST=true` is set).
  - **OAuth Callbacks Required:**
    - GitHub: `https://<your-project>.vercel.app/api/auth/callback/github`
    - Google: `https://<your-project>.vercel.app/api/auth/callback/google`
- **WebContainers & Headers:** [next.config.ts](next.config.ts) sets `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` on `/:path*`, enabling `SharedArrayBuffer` for `@webcontainer/api`.
- **Filesystem / Serverless Tracing:**
  - [app/api/template/[id]/route.ts](app/api/template/[id]/route.ts) reads `starters/` from `process.cwd()` using `/*turbopackIgnore: true*/`.
  - **Gap:** Without `outputFileTracingIncludes` in [next.config.ts](next.config.ts), Vercel's serverless bundle for `/api/template/[id]` will not include `starters/` (690 files, 10.18 MB), causing runtime `ENOENT` errors when loading starters.
- **Rate Limiting:** [lib/rate-limit.ts](lib/rate-limit.ts) uses Upstash Redis REST if `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are set, otherwise falls back to an in-memory `Map` (ephemeral per serverless instance).
- **Environment Variables Found in Source (Names Only):**
  - Required: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AICREDITS_API_KEY` (or `AI_API_KEY` / `OPENAI_API_KEY`).
  - Optional: `AI_PROVIDER`, `AI_MODEL`, `AI_BASE_URL`, `AI_TEMPERATURE`, `AI_MAX_TOKENS`, `AI_TOP_P`, `AI_MAX_CONTEXT_MESSAGES`, `AI_MAX_CONTEXT_TOKENS`, `AI_TIMEOUT_MS`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
  - Present in local `.env`: `DATABASE_URL`, `AUTH_SECRET`, `AICREDITS_API_KEY`, `GEMINI_API_KEY`.
- **Deployment Config & Git State:** No `vercel.json` or `.vercel/` directory; `vercel` CLI is not installed globally. Local working tree has uncommitted changes (including `app/docs/`, `app/playgrounds/`, `app/settings/`). Note: `CHANGELOG.md` and `PROJECT_MASTER_GUIDE.md` are local-only untracked files and must remain unpushed.

## 2. Deployment Plan
1. **Phase 2 (Prepare Project):**
   - Add `"postinstall": "prisma generate"`, `"engines": { "node": ">=20.0.0" }`, and `"dotenv"` in `package.json`.
   - Add `trustHost: true` in `auth.ts`.
   - Add `outputFileTracingIncludes: { "/api/template/[id]": ["./starters/**/*"] }` in `next.config.ts`.
   - Verify `npx prisma generate`, `npx tsc --noEmit`, `npm run build`, and tests pass locally.
2. **Phase 3 (MongoDB Atlas M0):**
   - Verify existing `DATABASE_URL` Atlas cluster status, network access (`0.0.0.0/0` for Vercel dynamic IPs), and least-privilege DB user.
3. **Phase 4 (Vercel Hobby):**
   - Authenticate Vercel CLI (`npx vercel login`) or connect GitHub repo in Vercel Dashboard, link project, set production env vars, and deploy.
4. **Phase 5 (OAuth):**
   - Register production `*.vercel.app` callback URLs in GitHub & Google OAuth apps and set `AUTH_GITHUB_*` / `AUTH_GOOGLE_*` in Vercel.
5. **Phase 6–7 (Verify & Report):**
   - Run production smoke tests across all 13 checklist items and write `DEPLOYMENT_REPORT.md`.
