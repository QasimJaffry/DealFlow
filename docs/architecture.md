# Dealflow AI — architecture

## Monorepo

- **`apps/web`** — Next.js 16 (App Router). Server Components for data reads where practical; client components for forms, deal detail, and AI interactions. API routes under `/api/ai/*` call OpenRouter (or the mock adapter in `@dealflow/shared`).
- **`apps/mobile`** — Expo SDK 55, Expo Router. Uses the same Supabase project; **Quick capture** writes `activities` rows for a deal UUID.
- **`packages/shared`** — Zod schemas, enums (`deal_stage`, `activity_type`, …), AI adapter types, and `createMockAiAdapter()`.
- **`packages/ui`** — Shared design tokens (colors).

## Backend

- **Supabase Auth** — Email/password; JWT stored in cookies (web) or AsyncStorage (mobile).
- **Postgres** — Workspace-scoped entities; **RLS** via `user_workspace_ids(auth.uid())` (membership + owned workspaces).
- **Storage** — Bucket `dealflow-files`; paths `{workspace_id}/{deal_id}/{filename}`; policies restrict by workspace.

## AI

- Browser never holds AI provider secrets. Server routes validate the session, then call `generateSummaryAi` / `extractActionsAi` / `draftFollowUpAi` / `transcribeAudioAi` in `apps/web/src/lib/ai/openrouter.ts`.
- Transcription provider is configurable (`TRANSCRIPTION_PROVIDER`): fixed provider (`openrouter`, `openai`, `groq`) or `auto` fallback order.
- Failures fall back to the mock adapter; raw notes remain editable.

## Environment

| Variable | Where |
|----------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Web |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Web |
| `OPENROUTER_API_KEY` | Web (server only) |
| `TRANSCRIPTION_PROVIDER` | Web (server only) |
| `OPENAI_API_KEY` | Web (server only, optional STT) |
| `GROQ_API_KEY` | Web (server only, optional STT) |
| `EXPO_PUBLIC_SUPABASE_*` | Mobile |
