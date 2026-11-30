-- Candidate helper only; does not change Storage policies or sign URLs.
-- Requires public_snapshot_candidate.sql. Review exact media slots before production.
create or replace function public.nvstudio_share_media_allowed(p_token text,p_path text)
returns boolean language sql stable security invoker set search_path = '' as $$
 select case when p_path is null or p_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{64}\.[a-z0-9]{1,8}$' then false
 else coalesce((s->>'status'='ok') and jsonb_path_exists(s->'snapshot', '$.** ? (@ == $ref)', jsonb_build_object('ref','nvmedia:'||p_path)),false) end
 from (select public.nvstudio_get_share(p_token) as s) q;
$$;
revoke all on function public.nvstudio_share_media_allowed(text,text) from public;
grant execute on function public.nvstudio_share_media_allowed(text,text) to anon,authenticated;
