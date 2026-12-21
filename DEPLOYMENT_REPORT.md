# Deployment Report — AI Code Editor

- **Production URL:** `https://ai-code-editor-sigma.vercel.app`
- **Deployment URL:** `https://ai-code-editor-e0sl2y7cj-ruchitaadwitya-3439.vercel.app`
- **Vercel Project:** `ruchitaadwitya-3439/ai-code-editor` (Hobby tier)
- **Inspector URL:** `https://vercel.com/ruchitaadwitya-3439/ai-code-editor/5NGWfg9G2W61z5wsEuf2Dq8krdcM`
- **GitHub Repository:** `https://github.com/Aadwitya-Ruchit/ai-code-editor` (deployed directly via Vercel CLI; GitHub auto-deploy link pending GitHub Login Connection in Vercel)

## Database Connection Status
- **Provider:** MongoDB Atlas M0 (`cluster0.ucbt81n.mongodb.net`, database `ai-code-editor`)
- **Status:** Verified connected locally via Prisma (`ping: {"ok":1}`, `2` existing users preserved). Live production DB write/read awaits authenticated browser sign-in after OAuth callback registration.

## Environment Variables Configured (Production — Names Only)
- `DATABASE_URL`
- `AUTH_SECRET`
- `AUTH_GITHUB_ID`
- `AUTH_GITHUB_SECRET`
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `AICREDITS_API_KEY`
- `GEMINI_API_KEY`

## Build & Deployment Status
- Local `npx tsc --noEmit` & `npm run build`: **Passed** (`0` errors, 12 routes)
- Remote `npx vercel deploy --prod --yes`: **READY** (built in `72.4s`, Prisma Client generated via `postinstall`)

## Live Smoke Test Results (`https://ai-code-editor-sigma.vercel.app`)
- `GET /docs`: **200 OK** (public access verified)
- `GET /auth/sign-in`: **200 OK**
- `GET /api/auth/providers`: **200 OK** (GitHub & Google providers active with `https://ai-code-editor-sigma.vercel.app/api/auth/callback/{github,google}`)
- `GET /`, `/dashboard`, `/playgrounds`, `/settings` (unauthenticated): **307 → `/auth/sign-in`** (middleware protection active)
- Cross-Origin Isolation headers (`COOP: same-origin`, `COEP: require-corp`): **Verified present** on all tested responses
- Authenticated flows (OAuth login, Dashboard, Playground CRUD/save/`updatedAt`, Settings, AI Chat/Completion, WebContainers): **Pending** OAuth callback URL registration and interactive browser verification

## Remaining Manual Configuration
1. **GitHub OAuth App:** Add Authorization callback URL:
   `https://ai-code-editor-sigma.vercel.app/api/auth/callback/github`
2. **Google OAuth Client:** Add Authorized redirect URI:
   `https://ai-code-editor-sigma.vercel.app/api/auth/callback/google`
   *(And add `https://ai-code-editor-sigma.vercel.app` to Authorized JavaScript origins if configured.)*
3. *(Optional)* Connect GitHub Login Connection in Vercel (`Account Settings → Login Connections`) and run `npx vercel git connect` for automatic deploys on push.

## Free-Tier Limitations
- **Vercel Hobby:** Serverless function execution limits, no team seats, non-commercial usage terms.
- **MongoDB Atlas M0:** 512 MB storage, shared CPU/RAM, auto-pauses after extended inactivity.
- **Rate Limiting:** Falls back to per-instance in-memory `Map` unless free Upstash Redis env vars are added.

## Rollback Instructions
- In Vercel Dashboard → `ai-code-editor` → **Deployments** → select a previous deployment → **Promote to Production**, or run `npx vercel rollback`.
