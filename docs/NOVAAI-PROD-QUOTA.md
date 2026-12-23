# NovaAI production bridge — draft, NOT deployed

This is an isolated source-code POC. Do not copy the whole folder back to main; integration is the explicit six-file list below. No database or production env has been changed. The default further simplifies provisioning: no DB secret, no service role. The optional HMAC variant is preserved under optional-hmac/ for future review only, NOT part of the default. The copied TEST registry must be regenerated/verified against the final **production** action registry before enabling: a mismatch is a deployment blocker.

## Configuration (all server-only except the already-existing publishable Supabase config)

- Vercel production only, branch main, official host `novavisio-studio.vercel.app`.
- `NOVAAI_PROD_READY=1` **last**, after migration, workflow, provider cap, real auth and tests approved; absent/off means HTTP 404.
- `NOVAAI_PROD_N8N_WEBHOOK`: exact hardcoded URL from `api/_novaai-prod.js`. This is a separate dedicated production workflow/path, **not** the TEST workflow.
- `NOVAAI_PROD_N8N_SECRET`: independent high entropy header key (32–512 visible ASCII chars), sent only as X-NovaAI-Key to fixed upstream URL. No JWT, user ID, quota credentials, project or client media in model body.
- Existing `NOVAGEN_DIRECTORY_OWNER_ID`, project URL and publishable/anon key used by the owner-verification helper (no service role). Owner auth verified via Supabase /auth/v1/user before reservation.
- DB DBA provisioning: migration creates no owner configuration row. After explicit approval, DBA inserts the singleton with the exact owner UUID only. Missing or mismatched config => no model call. No credential sent to browser. Existing `nvstudio_ai_usage` untouched.

## Route / contract

Existing function `GET/POST /api/agent/health?novaai-prod=1` reused, preserving legacy and `novaai-pilot=1`. No 13th Vercel function. POST accepts ONLY `{message,requestId,mode:"actions-v3"}` (canonical UUID, max 3000 chars, reject recognisable private data). GET authenticates and returns configuration/registry revision; not a DB readiness probe and no quota spent.

1. Fail closed unless prod/main/flag, official host and same-origin; Supabase verifies owner JWT. 
2. Validate message and select static registry subcatalogue (max ten actions), with checked-in non-sensitive rules and strict schema. No application project, name, actual media, journal or client context is automatically sent. Pattern filtering cannot identify every free-text name; frontend must require explicit consent and filter known project/client names locally, never auto-populate project data.
3. Before any upstream call, POST to same project's fixed RPC endpoint using owner bearer + publishable key and nonce UUID. Supabase checks auth.uid against private singleton, locks config row, deduplicates request UUID and reserves max 8 per UTC day. Lock row also gets serial increment so stale repeatable-read snapshots fail rather than bypass counter.
4. Only exact scalar result `reserved` permits upstream call. `duplicate` -> 409; `limit` -> 429; RPC failure/bad output/missing migration/missing config -> 503. Reservation is spent even if upstream errors/timeouts because execution might have occurred. No retry/refund/replay. No response persistence.
5. The production n8n workflow must accept actions-v3 only, authenticate header, have independent durable provider/credit hard cap and return **one completed** provider: `{answer:string,providers:[{id:"openai",status:"complete",text:"<strict JSON>"}]}`. Optional Claude/Muse metadata strictly skipped and no text is accepted for compatibility and discarded. Any completed or failed extra provider, duplicate provider, non-empty skipped text, or invalid plan is rejected. Server validates plan against selected static catalogue, outputs proposed typed actions only, never applies/executes them. Invalid/cross-provider output rejected. Empty valid list is intentionally safe. Local app validates again against the real project and asks action confirmation. Never auto-apply, publish, mutate Cloud, or execute arbitrary JS.
6. RPC balance is not editable by any user. Table schema private, RLS/no policies, direct table grants revoked. Public invoker wrapper delegates to private definer with empty search path and fully qualified names, explicit authenticated execute only. Authenticated non-owner cannot reserve. Owner can invoke the RPC directly, but can only burn its own allowance; it cannot increase/reset it or access the authenticated n8n endpoint. Nonce is one-use tied to owner/JWT and immutable request UUID across UTC midnight. DB stores owner UUID, day, UUID nonce only (and owner config, serialization counter), no secret/message/body/result. Replay UUID retained indefinitely to prevent replay across days; at max 8/day ~2920 rows/year. Retention must not delete replay keys without a replacement replay policy.

## Tests / limitations

Run `node --test tests/novaai-prod.test.js` (mock auth, quota and model; no real network/credentials). Default SQL draft requires no extension. `sql/test-novaai-production-quota.sql` exercises grants/owner/dedup/8-limit/cross-day in one rolled-back disposable local DB after migration. Also run a **real concurrent PostgreSQL** test across 12 separate transactions/instances with the same fixture owner and distinct UUID nonces, assert exactly 8 reserved/4 limit and all replays duplicate, plus repeatable-read contention fails closed. PostgreSQL/psql/Supabase CLI not present in this environment, so SQL is not execution-certified; create migration filename using CLI `supabase migration new novaai_production_quota` in reviewed repo, test on isolated local Supabase, run advisors, and only then request production migration/flag approval. No schema change ever applied here. Node parallel mock test establishes correct API gating but is **not** proof of the SQL race contract.

Current production owner JWT and actual production workflow/provider credits are not certified by this POC. Do not enable until final registry parity check/build, SQL integration/race/grants/advisors tests, n8n workflow contract/hard cap, actual owner and anonymous/no-owner checks are all confirmed. End-to-end 25s upstream timeout and 45s Vercel function max duration are conservative; verify actual platform plan/timeout before enable.

## Integration list (minimum)

- `api/_novaai-prod.js`
- `api/_novaai-catalogue.generated.js` (regenerate against production)
- `api/_novaai-dynamic-catalogue.js`
- `api/agent/health.js` (dispatch only; merge latest existing route)
- `tests/novaai-prod.test.js`
- SQL via CLI migration + local SQL contract test; this draft/docs are not migrations and must not be added as auto-run.
