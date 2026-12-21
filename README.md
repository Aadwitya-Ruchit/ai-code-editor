# AI Code Editor (VibeCode Editor)

**Live Application:** [https://ai-code-editor-sigma.vercel.app](https://ai-code-editor-sigma.vercel.app)

AI Code Editor is an in-browser, AI-assisted Cloud Integrated Development Environment (IDE) built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Monaco Editor**, and **WebContainers** (`@webcontainer/api`). Rather than spinning up server-side virtual machines or Docker containers, it boots a WebAssembly-based Node.js runtime directly inside the browser tab.

Developers can authenticate with GitHub or Google, scaffold multi-framework projects, edit code with inline AI ghost-text completions and a playground-aware AI chat assistant, run `npm install` and dev servers in an embedded `xterm.js` terminal, and preview live output in-browser.

---

## Table of Contents

- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Application Architecture & Folder Structure](#application-architecture--folder-structure)
- [Authentication (GitHub & Google OAuth)](#authentication-github--google-oauth)
- [Database Setup (MongoDB Atlas + Prisma)](#database-setup-mongodb-atlas--prisma)
- [AI Integration & API Configuration](#ai-integration--api-configuration)
- [WebContainer & Code Editor Functionality](#webcontainer--code-editor-functionality)
- [Local Installation & Development Setup](#local-installation--development-setup)
- [Environment Variables](#environment-variables)
- [Database / Prisma Setup Commands](#database--prisma-setup-commands)
- [Build & Testing Commands](#build--testing-commands)
- [Production Deployment (Vercel)](#production-deployment-vercel)
- [Acknowledgements](#acknowledgements)

---

## Key Features

- **Zero-Server In-Browser Compute:** Boots a sandboxed Node.js runtime directly in the browser via `@webcontainer/api` over WebAssembly and `SharedArrayBuffer`, eliminating VM cold starts and container hosting overhead.
- **Multi-Framework Project Starters:** Instantly scaffolds and runs projects across **React (Vite + TypeScript)**, **Next.js**, **Express**, **Vue**, **Hono**, and **Angular** from `starters/`.
- **VS Code-Grade Monaco Editor:** Full-featured code editing with syntax highlighting, TypeScript diagnostics, theme switching, bracket matching, dirty tab tracking, and real-time cursor selection tracking.
- **Inline AI Code Completions:** Ghost-text suggestions powered by `/api/code-completion` using surrounding cursor context and heuristics.
- **Playground-Aware AI Copilot ("Junior"):** Multi-turn conversational assistant (`/api/chat`) that injects bounded project structure, active file content, and selected code into the system prompt while persisting conversations and messages in MongoDB.
- **Integrated Terminal (`xterm.js`):** Embedded terminal emulator with interactive shell I/O, ANSI color rendering, search (`@xterm/addon-search`), web links (`@xterm/addon-web-links`), and dynamic resizing (`@xterm/addon-fit`).
- **Live Hot-Reloading Preview:** Listens for WebContainer `server-ready` port events and renders the running app in an embedded `<iframe>`.
- **Multi-Layer State Synchronization:** Synchronizes file edits across the Monaco buffer, Zustand client state, WebContainer in-memory virtual filesystem, and MongoDB via Next.js Server Actions.
- **Dashboard, Playgrounds, Docs & Settings:**
  - `/dashboard`: Project overview and template creation modal.
  - `/playgrounds`: Dedicated management view with search, template/starred filtering, sorting, and top-5 sidebar `Recent` tracking.
  - `/docs`: Public documentation route accessible without authentication.
  - `/settings`: Account and linked OAuth provider summary, theme switcher, and browser-persisted Editor/AI preferences.
- **Production-Hardened Security:** Enforces `COOP`/`COEP` headers for `SharedArrayBuffer`, object-level ownership checks (IDOR defense) on Server Actions and API routes, bounded payloads, and sliding-window rate limiting (Upstash Redis with in-memory fallback).

---

## Tech Stack

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `16.2.9` | Server Components, Server Actions, Route Handlers, `proxy.ts` |
| **Frontend Library** | React | `19.2.4` | UI rendering and concurrent hooks |
| **Language** | TypeScript | `^5` | Static type checking across client and server |
| **Styling & UI** | Tailwind CSS & shadcn/ui | `^4` / Radix UI | Responsive styling, dark/light themes, accessible primitives |
| **Code Editor** | Monaco Editor | `^0.56.0` | In-browser VS Code editor via `@monaco-editor/react` |
| **In-Browser Runtime** | WebContainers | `^1.6.4` | WebAssembly Node.js runtime via `@webcontainer/api` |
| **Terminal Emulator** | xterm.js | `^6.0.0` | Terminal UI via `@xterm/xterm` + fit, search, web-links addons |
| **Database & ORM** | MongoDB & Prisma | `^6.19.3` | MongoDB document persistence via Prisma Client singleton |
| **Authentication** | NextAuth.js (Auth.js) | `^5.0.0-beta.32` | JWT sessions, GitHub & Google OAuth, `@auth/prisma-adapter` |
| **State Management** | Zustand | `^5.0.14` | File tree, open tabs, dirty flags, and editor selection state |
| **AI Gateway** | AICredits / OpenAI-compatible | — | Configurable LLM backend (`openai/gpt-4o-mini` / `deepseek/deepseek-chat`) |
| **Rate Limiting** | Upstash Redis / Memory | — | Sliding-window request throttling with in-memory fallback |

---

## Application Architecture & Folder Structure

```text
[ BROWSER WORKSPACE ]
  ├── Monaco Editor ──────────► Inline Ghost Text (/api/code-completion)
  ├── File Explorer (Zustand) ─► Open Tabs, Dirty State, Active Selection
  ├── Terminal (xterm.js) ────► Bi-directional WebContainer shell streams
  └── Live Preview (iframe) ──► Binds WebContainer 'server-ready' URL
        │
        ▼
[ @webcontainer/api (Wasm Node.js) ]
        ▲  Fetch starters / Persist code tree
        ▼
[ NEXT.JS 16 BACKEND (proxy.ts + App Router) ]
  ├── Route Handlers:
  │     ├── /api/auth/[...nextauth]  ──► GitHub & Google OAuth callbacks
  │     ├── /api/template/[id]       ──► Reads starters/ from disk into JSON AST
  │     ├── /api/code-completion     ──► Cursor context completion
  │     ├── /api/chat                ──► Playground-aware AI chat + DB persistence
  │     └── /api/conversations/[id]  ──► Conversation & message CRUD
  └── Server Actions:
        ├── createPlayground, deleteProjectById, editProjectById, duplicateProjectById, toggleStarMarked
        └── SaveUpdatedCode, getPlaygroundById
        │
        ▼
[ PERSISTENCE & EXTERNAL SERVICES ]
  ├── MongoDB Atlas (User, Account, Playground, StarMark, TemplateFile, Conversation, ChatMessage)
  ├── AI Gateway (AICREDITS_API_KEY / AI_API_KEY / OPENAI_API_KEY)
  └── OAuth Providers (GitHub & Google)
```

### Repository Structure

```text
ai-code-editor/
├── app/
│   ├── (auth)/auth/sign-in/        # Sign-in page
│   ├── (root)/                     # Landing page
│   ├── api/
│   │   ├── auth/[...nextauth]/     # Auth.js route handler
│   │   ├── chat/                   # AI chat endpoint
│   │   ├── code-completion/        # Inline completion endpoint
│   │   ├── conversations/          # Conversation list & [id] endpoints
│   │   └── template/[id]/          # Starter template JSON serializer
│   ├── dashboard/                  # Dashboard view
│   ├── docs/                       # Public /docs page
│   ├── playground/[id]/            # Main IDE workspace (Monaco + WebContainer)
│   ├── playgrounds/                # Playgrounds search/filter/sort view
│   └── settings/                   # Account, OAuth, theme, and editor settings
├── components/                     # Shared UI primitives & providers
├── hooks/                          # Shared React hooks
├── lib/
│   ├── ai/                         # AI config, prompts, and gateway provider
│   ├── db.ts                       # Prisma client singleton
│   ├── playground-filters.ts       # Recent, search, filter, and sort helpers
│   ├── rate-limit.ts               # Upstash Redis / in-memory rate limiter
│   ├── security-logger.ts          # Structured security audit logging
│   ├── settings.ts                 # LocalStorage editor/AI preferences helpers
│   └── template.ts                 # Starter enum-to-path mapping
├── modules/
│   ├── ai-chat/                    # AI chat drawer & markdown rendering
│   ├── auth/                       # Auth actions & UserButton
│   ├── dashboard/                  # Sidebar, project table, modals, actions
│   ├── home/                       # Header & landing components
│   ├── playground/                 # Monaco editor, file explorer, Zustand store
│   ├── settings/                   # SettingsPanel component
│   └── webcontainers/              # WebContainer lifecycle, transformer, terminal
├── prisma/
│   └── schema.prisma               # MongoDB Prisma schema
├── public/                         # Logos and static SVG assets
├── starters/                       # On-disk starter templates (react-ts, nextjs, express-simple, vue, hono-nodejs-starter, angular, etc.)
├── tests/                          # Automated regression & verification scripts
├── auth.config.ts                  # GitHub & Google OAuth provider config
├── auth.ts                         # NextAuth v5 adapter, JWT/session callbacks, trustHost
├── next.config.ts                  # COOP/COEP headers, CSP, image remotePatterns, outputFileTracingIncludes
├── package.json                    # Scripts, Node >=20 engine, dependencies
├── prisma.config.ts                # Prisma 6 config loading dotenv & DATABASE_URL
├── proxy.ts                        # Route protection middleware (public /docs, auth redirects)
└── routes.ts                       # Public, auth, and API auth route definitions
```

---

## Authentication (GitHub & Google OAuth)

Authentication is handled by **NextAuth v5 (`next-auth@5.0.0-beta.32`)** with `@auth/prisma-adapter` and JWT sessions (`strategy: "jwt"`):

- **Providers (`auth.config.ts`):** GitHub (`AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`) and Google (`AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`).
- **Account Linking & Callbacks (`auth.ts`):**
  - `signIn` creates the `User` and `Account` on first login, or links a new `Account` when an existing user signs in with another provider sharing the same email.
  - `jwt` and `session` attach `user.id` and `user.role` (`USER` by default) to the session.
  - `trustHost: true` is enabled for reverse-proxy deployments such as Vercel.
- **Route Protection (`proxy.ts` & `routes.ts`):**
  - `/docs` is publicly accessible (`publicRoutes`).
  - `/api/auth/*` is excluded from redirect protection.
  - Unauthenticated requests to protected routes (`/`, `/dashboard`, `/playgrounds`, `/settings`, `/playground/[id]`) redirect to `/auth/sign-in`.
- **OAuth Callback URLs:**
  - Local:
    - GitHub: `http://localhost:3000/api/auth/callback/github`
    - Google: `http://localhost:3000/api/auth/callback/google`
  - Production:
    - GitHub: `https://ai-code-editor-sigma.vercel.app/api/auth/callback/github`
    - Google: `https://ai-code-editor-sigma.vercel.app/api/auth/callback/google`

---

## Database Setup (MongoDB Atlas + Prisma)

- **ORM:** Prisma `^6.19.3` with `provider = "mongodb"` in `prisma/schema.prisma` and `prisma.config.ts` (which loads `dotenv/config` and reads `DATABASE_URL`).
- **Models:** `User`, `Account`, `Playground`, `StarMark`, `TemplateFile`, `Conversation`, and `ChatMessage`.
- **Client Generation:** `postinstall` in `package.json` runs `prisma generate` automatically after `npm install` or `npm ci`.
- **MongoDB Atlas Network Access:** Ensure your Atlas cluster allows connections from your local IP for development, and `0.0.0.0/0` (or your Vercel/hosting IP ranges) for serverless production deployments.

---

## AI Integration & API Configuration

Centralized AI configuration lives in `lib/ai/config.ts`:

- **Default Provider & Endpoint:** Defaults to `AI_PROVIDER="aicredits"` (`https://api.aicredits.in/v1/chat/completions`) with model `openai/gpt-4o-mini` (or `gpt-4o-mini` when `AI_PROVIDER="openai"`).
- **API Key Resolution Order:** Checks `AI_API_KEY`, then `AICREDITS_API_KEY`, then `OPENAI_API_KEY`.
- **Endpoints:**
  - `POST /api/code-completion`: Analyzes cursor context and surrounding lines to return inline ghost-text completions (rate-limited at 45 req/min).
  - `POST /api/chat`: Accepts optional `playgroundContext` (project title, template, up to 100 file paths, active file up to 35,000 chars, selected code up to 20,000 chars), formats `<playground_context>` delimiters, and persists messages to MongoDB (rate-limited at 25 req/min).
  - `GET/POST/DELETE /api/conversations` and `/api/conversations/[id]`: Manages user-owned conversation histories.

---

## WebContainer & Code Editor Functionality

- **Cross-Origin Isolation (`next.config.ts`):** Sends `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` on `/:path*` so browsers enable `SharedArrayBuffer` for `@webcontainer/api`.
- **Workspace Lifecycle (`modules/webcontainers/` & `modules/playground/`):**
  1. `/api/template/[id]` serializes the requested starter directory from `starters/` into a JSON tree (or loads saved `TemplateFile` JSON from MongoDB).
  2. `WebContainerPreview` mounts the virtual filesystem, runs `npm install`, streams stdout/stderr to `xterm.js`, and starts the dev server.
  3. On `server-ready`, the preview `<iframe>` binds to the WebContainer's local virtual URL.
  4. Saving (`Ctrl+S` or **Save**) writes to the WebContainer virtual FS and persists to MongoDB via `SaveUpdatedCode` (updating `Playground.updatedAt`).

### Keyboard Shortcuts

| Keybinding | Action | Description |
| :--- | :--- | :--- |
| `Ctrl + S` | **Save Active File** | Writes changes to WebContainer virtual FS and persists to MongoDB |
| `Ctrl + Space` | **Trigger AI Suggestion** | Manually requests an inline completion at the cursor |
| `Tab` | **Accept AI Suggestion** | Inserts active ghost-text suggestion (or normal indentation if none) |
| `Esc` | **Dismiss Suggestion** | Hides the active inline ghost-text suggestion |

---

## Local Installation & Development Setup

### Prerequisites

- **Node.js:** `>=20.0.0` (verified on Node 20+ / 24 LTS)
- **npm:** `v10+` recommended
- **MongoDB:** MongoDB Atlas cluster or local MongoDB instance
- **OAuth Apps:** GitHub OAuth App and Google OAuth Client ID
- **AI Key:** AICredits API key or OpenAI-compatible API key

### 1. Clone the Repository

```bash
git clone https://github.com/Aadwitya-Ruchit/ai-code-editor.git
cd ai-code-editor
```

### 2. Install Dependencies

Using `npm ci` (clean install from `package-lock.json`) or `npm install` also triggers `postinstall` (`prisma generate`):

```bash
npm ci
```

### 3. Create `.env`

On **Windows (PowerShell)**:

```powershell
New-Item -ItemType File .env
```

On **Linux / macOS**:

```bash
touch .env
```

Add the variables listed in [Environment Variables](#environment-variables).

### 4. Push Prisma Schema & Start Dev Server

```bash
npx prisma db push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or `http://127.0.0.1:3000`) so `COOP`/`COEP` cross-origin isolation headers apply properly for WebContainers.

---

## Environment Variables

> [!WARNING]
> Never commit `.env`, `.env.local`, API keys, database URLs, or OAuth secrets to Git.

### Required

| Variable | Description | Example / Placeholder |
| :--- | :--- | :--- |
| `DATABASE_URL` | MongoDB connection string used by Prisma | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/ai-code-editor?retryWrites=true&w=majority` |
| `AUTH_SECRET` | Secret key for signing Auth.js JWTs (`npx auth secret`) | `your_generated_auth_secret` |
| `AUTH_GITHUB_ID` | GitHub OAuth App Client ID | `your_github_oauth_client_id` |
| `AUTH_GITHUB_SECRET` | GitHub OAuth App Client Secret | `your_github_oauth_client_secret` |
| `AUTH_GOOGLE_ID` | Google OAuth Client ID | `your_google_oauth_client_id` |
| `AUTH_GOOGLE_SECRET` | Google OAuth Client Secret | `your_google_oauth_client_secret` |
| `AICREDITS_API_KEY` | Primary AI gateway key (or set `AI_API_KEY` / `OPENAI_API_KEY`) | `your_aicredits_api_key` |

### Optional

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `NEXTAUTH_URL` | Canonical app URL (useful for local development or custom domains) | `http://localhost:3000` |
| `AI_PROVIDER` | AI provider mode (`"aicredits"` or `"openai"`) | `aicredits` |
| `AI_MODEL` | Override default chat/completion model | `openai/gpt-4o-mini` |
| `AI_BASE_URL` | Custom OpenAI-compatible chat completions endpoint | `https://api.aicredits.in/v1/chat/completions` |
| `AI_API_KEY` | Generic AI API key (checked before `AICREDITS_API_KEY`) | `your_ai_api_key` |
| `OPENAI_API_KEY` | OpenAI key fallback when using `AI_PROVIDER="openai"` | `your_openai_api_key` |
| `AI_TEMPERATURE` | Sampling temperature | `0.7` |
| `AI_MAX_TOKENS` | Max completion tokens | `1500` |
| `AI_TOP_P` | Nucleus sampling parameter | `0.9` |
| `AI_MAX_CONTEXT_MESSAGES` | Max conversation messages sent to the LLM | `20` |
| `AI_MAX_CONTEXT_TOKENS` | Context token budget | `8000` |
| `AI_TIMEOUT_MS` | Upstream AI request timeout in milliseconds | `45000` |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL for distributed rate limiting | `https://<db>.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token (falls back to in-memory `Map` if omitted) | `your_upstash_rest_token` |

---

## Database / Prisma Setup Commands

```bash
# Generate Prisma Client types (also runs automatically via npm postinstall)
npx prisma generate

# Push schema changes to MongoDB
npx prisma db push

# Open Prisma Studio to inspect collections locally
npx prisma studio
```

---

## Build & Testing Commands

### `package.json` Scripts

| Command | Underlying Script | Description |
| :--- | :--- | :--- |
| `npm run dev` | `next dev` | Starts the local Next.js development server |
| `npm run build` | `next build` | Creates the optimized production build |
| `npm run start` | `next start` | Serves the production build locally |
| `npm run lint` | `eslint` | Runs ESLint across the project |

### Type Checking & Regression Suites

```bash
# TypeScript static type check
npx tsc --noEmit

# Bugfix regression test suite (starter paths, file tree isolation, batch save, image config, favorites)
npx tsx tests/bugfix-regression.test.ts

# Audit features regression test suite (recent limits, search/filter/sort, /docs, /settings, ownership, tracing)
npx tsx tests/audit-features.test.ts

# Playground AI chat context test suite
npx tsx tests/playground-chat-context.test.ts

# Security verification suite (requires running local server & .env)
npx tsx --env-file=.env tests/security-verification.ts
```

---

## Production Deployment (Vercel)

- **Live Production URL:** [https://ai-code-editor-sigma.vercel.app](https://ai-code-editor-sigma.vercel.app)

Key production configurations already present in this repository:
1. **`package.json`:** Pins `"engines": { "node": ">=20.0.0" }` and runs `"postinstall": "prisma generate"` so Vercel generates the Prisma Client during install.
2. **`auth.ts`:** Sets `trustHost: true` for Vercel's proxy headers.
3. **`next.config.ts`:**
   - Configures `outputFileTracingIncludes: { "/api/template/**": ["./starters/**/*"] }` so Vercel serverless bundles for `/api/template/[id]` include the on-disk starter templates.
   - Restricts `images.remotePatterns` to `avatars.githubusercontent.com` and `lh3.googleusercontent.com`.
   - Enforces `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` on `/:path*`.
4. **Vercel Environment Variables:** Configure `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `AICREDITS_API_KEY` (plus optional `UPSTASH_REDIS_REST_*` for distributed rate limiting) in Vercel Project Settings.
5. **OAuth Callbacks:** Register `https://ai-code-editor-sigma.vercel.app/api/auth/callback/github` in GitHub OAuth settings and `https://ai-code-editor-sigma.vercel.app/api/auth/callback/google` in Google Cloud Console.

---

## Acknowledgements

- [Next.js](https://nextjs.org/) by Vercel
- [WebContainers](https://webcontainers.io/) by StackBlitz
- [Monaco Editor](https://microsoft.github.io/monaco-editor/) by Microsoft
- [Auth.js / NextAuth](https://authjs.dev/)
- [xterm.js](https://xtermjs.org/)
- [Prisma](https://www.prisma.io/)
- [shadcn/ui](https://ui.shadcn.com/)
