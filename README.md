# DealFlow

A small CRM for freelancers, with a Next.js web app and an Expo mobile app on the same Supabase backend. You keep clients, deals and tasks in it, and the AI side does the boring bits: summarise a deal, pull out next actions, draft a follow-up, transcribe a voice note. Suggested actions only become tasks after you approve them.

Still in development and not used by anyone yet. You can try the whole UI without any keys (see below).

![DealFlow on web and mobile](docs/screenshots/cover.png)

## Screens

| Web dashboard | Pipeline | Tasks |
|---|---|---|
| ![Web dashboard](docs/screenshots/web-dashboard.png) | ![Web deals](docs/screenshots/web-deals.png) | ![Web tasks](docs/screenshots/web-tasks.png) |

| Mobile home | Mobile pipeline | AI on a deal |
|---|---|---|
| ![Mobile dashboard](docs/screenshots/mobile-dashboard.png) | ![Mobile deals](docs/screenshots/mobile-deals.png) | ![Mobile AI](docs/screenshots/mobile-ai.png) |

## What's in it

- Email sign-in and workspaces (Supabase auth, row-level security on every table)
- Clients, deals and tasks, with a kanban pipeline, priorities and an activity timeline
- A deal page with notes, reminders and file uploads to a private Supabase Storage bucket
- AI on a deal: summary, next actions, follow-up draft and audio transcription. Every result is saved to `ai_generations` and shows up in the deal's activity
- The mobile app has the same screens as the web app, plus a quick capture tab

## How the AI calls work

All model calls go through Next.js routes under `/api/ai/*`, so no keys ever ship in the web or mobile app. The mobile app calls those same routes.

Text generation goes through OpenRouter. For transcription, `TRANSCRIPTION_PROVIDER=auto` tries OpenRouter, OpenAI and Groq in turn, using whichever keys you've set.

If there's no key, or a provider call fails, a mock adapter returns placeholder text so the screens still work. That's also what powers the no-keys demo.

## Stack

Next.js 16 with React 19 and Tailwind 4 for web. Expo SDK 55 (React Native 0.83) with Expo Router for mobile. Supabase for Postgres, auth and storage. TanStack Query, React Hook Form and Zod. It's an npm workspaces monorepo: `apps/web`, `apps/mobile`, and shared types and schemas in `packages/shared`.

## Run it

Needs Node 22+.

```bash
git clone https://github.com/QasimJaffry/DealFlow.git
cd DealFlow
npm install
npm run dev:web
```

With no `.env` file, the web app starts in demo mode with sample data and no sign-in.

For the mobile app, copy `apps/mobile/.env.example` to `apps/mobile/.env` and run `npm run dev:mobile`. Set `EXPO_PUBLIC_WEB_API_URL` to your web app's URL so the AI routes are reachable from the phone.

To use a real backend, put your Supabase URL and anon key in `apps/web/.env.local`, then run the two files in `supabase/migrations` in order. The second one creates the storage bucket that file uploads need. For AI, set `OPENROUTER_API_KEY`, and optionally `OPENAI_API_KEY` or `GROQ_API_KEY` for transcription.

`docs/architecture.md` has a short overview of how it fits together.

## Not done yet

- Almost no tests (one small file) and no CI
- Email and calendar sync, push notifications, an offline write queue, and team permissions
