# Dealflow AI

![Dealflow AI — cross-platform AI CRM](docs/screenshots/cover.png)

> AI‑native CRM for freelancers and small teams — web + mobile, Supabase backend, and built‑in deal/task automation.

Dealflow AI is a full‑stack monorepo that helps freelancers and small businesses manage client pipelines end‑to‑end. It pairs a **Next.js web dashboard** with an **Expo mobile app**, a **Supabase** backend (auth/data/storage), and **AI workflows** for deal summaries, action extraction, follow‑up drafting, and audio transcription.

It runs in **offline preview mode** out of the box (no `.env`, no Supabase), so anyone can `npm install` and see the full UI with realistic demo data.

---

## Preview

### Web (Next.js)

| Dashboard | Pipeline (kanban) | Tasks |
|---|---|---|
| ![Web dashboard](docs/screenshots/web-dashboard.png) | ![Web deals](docs/screenshots/web-deals.png) | ![Web tasks](docs/screenshots/web-tasks.png) |

### Mobile (Expo / React Native)

| Home | Pipeline | AI workspace |
|---|---|---|
| ![Mobile dashboard](docs/screenshots/mobile-dashboard.png) | ![Mobile deals](docs/screenshots/mobile-deals.png) | ![Mobile AI](docs/screenshots/mobile-ai.png) |

| Tasks | Clients | Sign in |
|---|---|---|
| ![Mobile tasks](docs/screenshots/mobile-tasks.png) | ![Mobile clients](docs/screenshots/mobile-clients.png) | ![Mobile login](docs/screenshots/mobile-login.png) |

---

## Stack (May 2026)

| Area | Version / choice |
|------|------------------|
| Web | Next.js **16.2.x**, React **19.2.x**, Tailwind **4**, App Router |
| Mobile | Expo **SDK 55**, React Native **0.83.x**, Expo Router **55** |
| API / DB | Supabase (**@supabase/supabase-js** 2.103.x, **@supabase/ssr**) |
| Data & forms | TanStack Query 5, React Hook Form, **Zod** validation |
| Shared | **`@dealflow/shared`** (enums, schemas, AI types) and **`@dealflow/ui`** (design tokens) |
| AI | OpenRouter / OpenAI / Groq for generation + transcription; **mock adapter** when keys are unset |
| Monorepo | npm **workspaces** (`apps/*`, `packages/*`) |

---

## Repository layout

```text
dealflow-ai/
  apps/web/                # Next.js dashboard (App Router)
  apps/mobile/             # Expo app (tabs: Home, Clients, Deals, Capture, Tasks, AI, Settings)
  packages/shared/         # Enums, Zod schemas, AI types, mock adapter
  packages/ui/             # Design tokens (colors)
  supabase/migrations/     # Schema + storage policies
  docs/                    # Architecture, design system, screenshots
```

---

## Features

- **Auth + workspaces** — Email/password (Supabase), required workspace onboarding, guarded app shells on web and mobile.
- **Clients, deals, tasks** — Kanban + list views, stage and priority controls, activity timeline, dashboard KPIs.
- **Deal workspace** — Notes, reminders, **file uploads** (Supabase Storage), AI summary / action extraction / follow‑up draft, audio transcription, and **one‑click "approve actions → tasks"**.
- **AI hub** — Server-side AI routes under `/api/ai/*` keep keys off the client. Mock adapter ensures flows never hard-fail when keys are missing.
- **Mobile parity** — The Expo app ships the same surfaces as web: dashboard, clients, deals (kanban) + deal detail, quick capture, tasks, AI hub, settings.
- **Offline preview mode** — No `.env`? The app boots into a fully populated demo state so reviewers can explore every screen instantly.

See `docs/architecture.md` for a concise system overview and `docs/design-system.md` for tokens and patterns.

---

## Quick start

**Requirements:** Node **22+**, npm. Optional: Expo Go / iOS / Android simulators for mobile.

**Zero‑config preview:** run `npm install` then `npm run dev:web` with **no** `.env` file. The app runs in **offline demo mode** (sample data, no auth). Add keys when you want real Supabase + AI.

### 1. Install

```bash
git clone https://github.com/QasimJaffry/DealFlow.git dealflow-ai
cd dealflow-ai
npm install
```

### 2. Run the web app

```bash
npm run dev:web
```

Open [http://localhost:3000](http://localhost:3000).

### 3. Run the mobile app

Copy `apps/mobile/.env.example` to `apps/mobile/.env` (Expo reads `EXPO_PUBLIC_*`). Then from the repo root:

```bash
npm run dev:mobile
```

For monorepo resolution, `apps/mobile/metro.config.js` watches the repo root.

### 4. (Optional) Connect Supabase

Copy `apps/web/.env.example` to `apps/web/.env.local` and fill in Supabase URL + anon key. Then, in the Supabase SQL editor, run migrations **in order**:

1. `supabase/migrations/20260412120000_init.sql` — tables, RLS, `on_auth_user_created` → `public.profiles`.
2. `supabase/migrations/20260412120001_storage.sql` — private bucket `dealflow-files` and storage policies (required for deal file uploads).

Optional demo data: edit and run `supabase/seed/demo_seed.sql` after you have a real `auth.users` id.

### 5. (Optional) Connect AI providers

- Summary / actions / follow‑up: set `OPENROUTER_API_KEY`.
- Transcription (`/api/ai/transcribe`): set `TRANSCRIPTION_PROVIDER` (`auto` by default) plus at least one STT key (`OPENROUTER_API_KEY`, `OPENAI_API_KEY`, or `GROQ_API_KEY`).
- Mobile: point `EXPO_PUBLIC_WEB_API_URL` at your Next.js URL so AI routes are reachable from the device.

### npm cache permissions (macOS)

If `npm` fails with `EPERM` on `~/.npm`, fix ownership once:

```bash
sudo chown -R $(whoami) ~/.npm
```

Or set `npm_config_cache` to a folder inside the project (e.g. `dealflow-ai/.npm-cache`).

---

## AI design

- Server‑side calls only on the web app; keys stay off the client.
- If OpenRouter fails or is unconfigured, **`createMockAiAdapter`** returns safe placeholder content so flows never hard‑fail.
- Transcription supports provider fallback: `TRANSCRIPTION_PROVIDER=auto` tries OpenRouter, then OpenAI, then Groq (for configured keys).
- AI outputs are stored in `ai_generations` and mirrored as `activities` where applicable.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev:web` | Next.js dev server |
| `npm run build:web` | Production build |
| `npm run dev:mobile` | Expo dev server |
| `npm run lint` | Lint the web app |
| `npm run typecheck` | Typecheck shared, web, and mobile workspaces |

---

## Roadmap

Email/calendar sync, push notifications, richer mobile auth UX, offline write queue, team permissions, and proposal/invoice modules.

---

## Suggested GitHub topics

`nextjs`, `expo`, `react-native`, `supabase`, `ai`, `typescript`, `monorepo`, `crm`, `tailwindcss`, `openrouter`

---

## License

Private / portfolio use — adjust as needed.
