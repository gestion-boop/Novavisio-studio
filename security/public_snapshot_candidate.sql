-- REVIEW CANDIDATE: apply only to isolated test database first.
-- Keep link tokens, revisions, expiry and public rendering data unchanged.
-- Rollback: restore the exact previous function in public_snapshot_rollback.sql.
BEGIN;
CREATE OR REPLACE FUNCTION public.nvstudio_get_share(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  s   public.nvstudio_shares;
  r   public.nvstudio_revisions;
  pub public.nvstudio_publications;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('status', 'invalid');
  end if;

  select * into s from public.nvstudio_shares where token = p_token;
  if found then
    if s.revoked_at is not null or s.expires_at <= now() then
      return jsonb_build_object('status', 'expired');
    end if;
    select * into r from public.nvstudio_revisions where project_id = s.project_id and revision = s.revision;
    return jsonb_build_object('status', 'ok', 'name', r.name, 'expires_at', s.expires_at, 'snapshot', (r.snapshot - ARRAY['comments','ignoredChecks','preparationComplete','interestInfo','interestPoints','clientProfile']::text[]));
  end if;

  select * into pub from public.nvstudio_publications where token = p_token;
  if not found then return jsonb_build_object('status', 'invalid'); end if;
  if pub.revoked_at is not null then return jsonb_build_object('status', 'expired'); end if;
  select * into r from public.nvstudio_revisions where project_id = pub.project_id and revision = pub.published_revision;
  return jsonb_build_object(
    'status', 'ok', 'name', r.name, 'expires_at', null, 'permanent', true,
    'published_at', pub.published_at, 'snapshot', (r.snapshot - ARRAY['comments','ignoredChecks','preparationComplete','interestInfo','interestPoints','clientProfile']::text[])
  );
end;
$function$
;
COMMIT;
