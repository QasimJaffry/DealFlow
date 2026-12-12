# Security notes

What the hardening branch changed, what it deliberately did not, and how to verify it.

## Database (RLS), `supabase/migrations/20261114120000_harden_rls.sql`

Fixed (each has a failing-before / passing-after test in `supabase/tests/`):

- Any workspace member could add members, promote themselves, rename the workspace or take ownership. Now only owners/admins manage members (admins cannot grant `owner`), workspace updates are admin-only, and ownership transfer goes through a guard trigger (new owner must already be a member).
- `user_workspace_ids(uid)` was callable with any uid and leaked other users' workspaces. It now only answers for `auth.uid()`.
- `profiles.workspace_id` could be pointed at a workspace the user does not belong to.
- A malformed storage path could break object listing; storage policies no longer cast path segments to uuid.
- Onboarding (`insert().select()` on `workspaces`) failed RLS because the owner was not yet a member; the select policy now includes `owner_id = auth.uid()`.

Not covered (known gaps):

- Removing members: there is no DELETE policy, so removal is denied for everyone. Add one deliberately.
- Cross-table integrity: a row can still reference another row from a different workspace of the same user (for example `deals.client_id`). Enforce with composite foreign keys or triggers.

Run: `PGHOST=... PGUSER=postgres supabase/tests/run.sh` (also in CI: `.github/workflows/rls-tests.yml`).
The suite runs on plain Postgres with a small Supabase shim, **not** a real Supabase stack. Verify on a staging project (or `supabase test db`) before relying on it in production.

## AI routes, `apps/web/src/app/api/ai/*`

Every route goes through `lib/ai/route-handler.ts`: config check (503), auth (401), per-user rate limit (429 + `Retry-After`), bounded body read (400 / 413), zod validation (400), run.

- Input caps: `lib/ai/guard.ts` `LIMITS`. The body is size-capped while streaming, not only via `Content-Length`.
- `tone` is a closed enum; it is interpolated into the system prompt and must never be free text.
- Upstream calls have timeouts (`AI_CHAT_TIMEOUT_MS`, default 25 s; `AI_TRANSCRIBE_TIMEOUT_MS`, default 45 s).
- Model output is schema-validated. With a key set, a failed or malformed reply is a 502 with a readable reason, and the failure is logged without user content. Sample output is only served when no model is configured, and the `X-AI-Source` header says so (`openrouter`, `openai`, `groq`, `mock`); the deal page saves that value as the generation's provider. An empty action list is a valid answer, not a failure.
- Logs are one JSON line per event and never contain user content or upstream error messages, only route, provider, status code, duration and field paths.
- Rate limits: `AI_RATE_LIMIT_PER_MIN` (default 20) and `AI_TRANSCRIBE_RATE_LIMIT_PER_MIN` (default 6), per user.

Limits to be aware of:

- The rate limiter is in process memory. On serverless or multi-instance hosts each instance counts separately, so it is a best-effort brake, not a hard quota. For a hard limit, implement `RateLimiter` over Redis/Upstash.
- Your host may enforce a smaller request-body limit than `LIMITS.audioBodyBytes`; long recordings can be rejected by the platform before reaching the route.

Run: `npm test -w web`.
