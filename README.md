# Dealflow AI

Dealflow AI is an AI-native CRM/workspace for freelancers and small teams to manage clients, deals, tasks, reminders, files, and follow-ups across web and mobile.

It combines a **Next.js web app** for day-to-day deal management, an **Expo mobile app** for fast capture and updates, **Supabase** for auth/data/storage, and **AI workflows** for summaries, action extraction, and follow-up drafting.

## GitHub repo description (copy-ready)

**Short description (About field):**  
`AI-native CRM for freelancers and small teams with web + mobile apps, Supabase backend, and built-in deal/task automation.`

**Long description:**  
`Dealflow AI is a full-stack monorepo that helps freelancers and small businesses manage client pipelines end-to-end. It includes a Next.js dashboard, an Expo mobile app, shared TypeScript packages, Supabase auth/database/storage, and AI-powered workflows for deal summaries, action-item extraction, follow-up drafting, and transcription.`

## Stack (April 2026)

| Area | Version / choice |
|------|------------------|
| Web | Next.js **16.2.x**, React **19.2.x**, Tailwind **4**, App Router |
| Mobile | Expo **SDK 55**, React Native **0.83.x**, Expo Router **55** |
| API / DB | Supabase (**@supabase/supabase-js** 2.103.x, **@supabase/ssr**) |
| Validation / shared types | **Zod** + **`@dealflow/shared`** workspace package |
| AI | OpenRouter/OpenAI/Groq for server AI + transcription; **mock adapter** when generation keys are unset |
| Monorepo | npm **workspaces** (`apps/*`, `packages/*`) |

## Repository layout

```text
dealflow-ai/
  apps/web/          # Next.js dashboard
  apps/mobile/       # Expo app (tabs: Home, Deals, Capture, Tasks, Settings)
  packages/shared/   # Enums, Zod schemas, AI types, mock adapter
  packages/ui/       # Design tokens (colors)
  supabase/migrations/
  docs/              # Architecture + design system
```

## Quick start

**Requirements:** Node **22+**, npm. Optional: Expo Go / simulators for mobile.

**Zero-config preview:** run `npm install` and `npm run dev -w web` with **no** `.env` file. The app runs in **offline demo mode** (sample data, no auth). Add keys when you want real Supabase + AI.

1. **Environment — web (optional at first)** — copy `apps/web/.env.example` to `apps/web/.env.local` and fill Supabase URL + anon key.
   - For AI summary/actions/follow-up: set `OPENROUTER_API_KEY`.
   - For transcription (`/api/ai/transcribe`): set `TRANSCRIPTION_PROVIDER` (`auto` by default) and at least one STT key (`OPENROUTER_API_KEY`, `OPENAI_API_KEY`, or `GROQ_API_KEY`).

2. **Database** — in the Supabase SQL editor, run migrations in order:

   - `supabase/migrations/20260412120000_init.sql` — tables, RLS, `on_auth_user_created` → `public.profiles`.
   - `supabase/migrations/20260412120001_storage.sql` — private bucket `dealflow-files` and storage policies (required for deal file uploads).

   Optional demo data: edit and run `supabase/seed/demo_seed.sql` after you have a real `auth.users` id.

3. **Install dependencies**

   ```bash
   cd dealflow-ai
   npm install
   ```

4. **Run web**

   ```bash
   npm run dev -w web
   ```

   Open [http://localhost:3000](http://localhost:3000).

5. **Run mobile** — copy `apps/mobile/.env.example` to `apps/mobile/.env` (Expo reads `EXPO_PUBLIC_*`). From repo root:

   ```bash
   npm run dev -w mobile
   ```

   For monorepo resolution, `apps/mobile/metro.config.js` watches the repo root.

### npm cache permissions (macOS)

If `npm` fails with `EPERM` on `~/.npm`, fix ownership once:

`sudo chown -R $(whoami) ~/.npm`

Or set `npm_config_cache` to a folder inside the project (e.g. `dealflow-ai/.npm-cache`).

## Features (MVP)

- Email/password auth (Supabase), workspace onboarding (required), guarded app shell.
- Clients, deals (kanban + list), tasks, dashboard metrics, activity timeline.
- **Deal detail:** stage + priority controls, notes, **reminders**, **file uploads** (Supabase Storage), AI summary / extract actions / follow-up draft, **audio transcription**; **extracted actions → approve as tasks** (server routes under `/api/ai/*`).
- Mobile (Expo): **same feature set as web** — auth, onboarding, **dashboard**, **clients**, **deals** (kanban) + **deal detail** (notes, reminders, files, AI, approve tasks), **quick capture**, **tasks**, **AI** hub, **settings**. Point `EXPO_PUBLIC_WEB_API_URL` at your Next.js URL so AI routes work from the device.
- See `docs/architecture.md` for a concise system overview.

## AI design

- Server-side calls only on the web app; keys stay off the client.
- If OpenRouter fails or is unconfigured, **`createMockAiAdapter`** returns safe placeholder content so flows never hard-fail.
- Transcription supports provider fallback: `TRANSCRIPTION_PROVIDER=auto` tries OpenRouter, then OpenAI, then Groq (for configured keys).
- AI outputs are stored in `ai_generations` and mirrored as `activities` where applicable.

## Scripts

| Command | Description |
|---------|----------------|
| `npm run dev -w web` | Next.js dev server |
| `npm run build -w web` | Production build |
| `npm run dev -w mobile` | Expo dev server |
| `npm run typecheck -w @dealflow/shared` | Typecheck shared package |

## Suggested GitHub topics

`nextjs`, `expo`, `react-native`, `supabase`, `ai`, `typescript`, `monorepo`, `crm`

## Roadmap (from product spec)

Email/calendar sync, push notifications, richer mobile auth UX, offline queue, team permissions, proposal/invoice modules.

## License

Private / portfolio use — adjust as needed.
