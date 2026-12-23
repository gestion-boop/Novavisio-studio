# NovaAI durable owner memory + feedback — local POC only
No migration, flag, production deployment, external model, data read, or project mutation was performed for this POC.

## Endpoint
`GET /api/agent/health?novaai-memory=1` owner-authenticated returns `{configured:boolean}`; configuration status only, not a DB readiness check. The POST list is the DB verification. Default-off flag `NOVAAI_MEMORY_READY=1` on Production/main, official host `novavisio-studio.vercel.app`; absent/off returns 404. Same-origin and owner's Supabase bearer token required. No service-role key. Existing health/pilot/production dispatch preserved; no 13th Vercel function.

All POST requests are JSON exact fields. Scope `{'scope':'global','projectId':null}` OR `{'scope':'project','projectId':'<UUID>'}`. A project ID must be chosen by the local editor and owned by the authenticated owner; neither collaborator access nor guessed IDs grant memory access. No name or project content sent to the endpoint.

| op | extra fields beyond scope |
|---|---|
| list | none |
| save-rule | key, value, confirmed:true |
| delete-rule | key, confirmed:true |
| create-ticket | id (new UUID), category, summary, descriptionTechnique, confirmed:true |
| delete-ticket | id, confirmed:true |
| treat-ticket | id, result, confirmed:true |

All successful POSTs return `{configured:true,rules:[{key,value}],tickets:[{id,category,summary,descriptionTechnique,status,result,createdAt,updatedAt}]}`, exact scope only. Dates UTC ISO milliseconds. `status:'pending'` requires `result:null`; treated results are a closed enum. Frontend uses `shared/novaaiMemoryContract.js` + `.d.ts` (pure enums/validation/types), no server bundle import. Examples: rule transition=soft, palette=project, cross=consistent. Rule values cannot contain free text, executable code, authorization, project names or instructions to publish. The exact allowed categories, summaries and results are in that shared module and mirrored in SQL constraints.

Feedback `descriptionTechnique` is an explicit reviewed, single-line human technical summary, 1–500 chars; no automatic raw-history capture. Present the exact text to the owner, warn: **do not enter names, client dossiers, addresses, contact data, URLs, credentials, or any secret; automatic filters cannot detect arbitrary names**. Frontend compares known private project/client names/IDs locally before sending (never transmit those known values); server and SQL reject common PII/URL/secret/identifier/code patterns and DB rejects exact known project names. Conservative false positives are intentional; allow rewrite, not bypass. The owner reviews both rule/feedback proposal and explicit confirmation before mutation. The backend requires literal confirmed:true on mutations; an owner intentionally calling the RPC directly is still subject to the same scope/typed/privacy constraints (server request is not a trusted proof of UI click). No arbitrary script/template/markup; no model ever receives feedback text.

## Storage and isolation
The additive draft `docs/novaai-owner-memory/novaai-owner-memory.sql` needs the separately approved quota owner allowlist table `novaai_prod_quota_private.owner_configuration`, with the exact owner UUID provisioned by DBA, and the existing `public.nvstudio_projects(id,owner_id,name)`. If missing, migration fails; no seed or additional secret. The RPC explicitly verifies auth.uid, the singleton owner allowlist, and exact project ownership; the private definer bypasses RLS only for these scoped operations, never treats collaborator access as ownership. A share lock protects the allowlist; a separate per-owner row lock serializes mutations and capacity checks, updated on mutation to fail stale repeatable-read snapshots. No quota counter/usage rows changed. Rules are one value per key/scope, upsert with last explicit confirmation; global/project isolation. Feedback IDs unique per owner; exact retry idempotent while present, conflicting reuse rejected. Delete does not create tombstones; no automatic retries after delete. 100 tickets per scope and 1000 total per owner. Treated status terminal except exact idempotent repeat; correction uses reviewed delete/recreate. Related project memory cascades on project deletion. Owner deletion cascades user-linked rows. DB tables private, RLS/no policies, direct grants revoked. Public invoker wrapper only authenticated; private definer search_path empty, explicit owner constraints. No text shared outside owner UI, no automatic model/deployment/changes to visits.

## Model rules-only helper — integrated, gated off
`readMemoryRulesForModel({auth,c,projectId,fetcher})` is internal-only. Caller first validates explicit memory-use consent, memory flag, owner auth, and current project context. `auth` is verified owner result {ok:true,bearer}, `c.auth` the configured Supabase endpoint/key/owner, projectId=null means global only. It reads private RPC op `list-rules` global and exact owner project; this branch never reads ticket descriptions. Returns only `[{scope:'global'|'project',key,value}]`. Any auth/ownership/RPC/schema failure throws; if user consented, stop external request, do not silently downgrade. Never send ID, ticket, description, timestamps, account fields or raw history. The production bridge selector keeps **max 8** model rules, 5 mandatory checked-in safety + at most 3 relevant user rules, project preference precedence over global (current explicit request and safety always win); The production bridge is wired to optional explicit memory consent plus the memory flag. It selects only static preference hints, not raw tickets or IDs; no n8n modification required. The flag is not enabled and no live DB/model execution was performed.

## Test status / deployment blocker
`node --test tests/novaai-memory.test.js`: mocked auth/DB, exact contracts, owner and scope denied, required confirmation, privacy patterns, response schema, rules-only helper, no actual network or provider. SQL draft and exact fixture PASSED on disposable PGlite 0.6.4 (PostgreSQL 19.0 WASM), with synthetic auth.users, auth.uid and nvstudio_projects, after loading the quota migration. Verified role/scope isolation, privacy, confirmation, idempotency, tickets/rules-only access and quota unchanged; 0 users/rules/tickets/owners after rollback. PGlite is single-connection: independent transaction concurrency and production PostgREST/RLS configuration remain unverified. Run concurrent caps/retries and deletion cascades on disposable server PostgreSQL/Supabase, then run advisors and verify grants/RLS. Real owner account and other-account HTTP tests remain required. Do not apply migration or enable flag until these are green and explicitly approved. Optional model consent is implemented and tested with mocked fetchers; actual DB and owner live verification remain prerequisites.

Copy only reviewed files:
- `api/_novaai-memory.js`
- `api/agent/health.js` (merge additive import/dispatch with current version)
- `shared/novaaiMemoryContract.js` and `.d.ts`
- `tests/novaai-memory.test.js`
- reviewed SQL migration/test and docs; don't copy the entire checkout.
