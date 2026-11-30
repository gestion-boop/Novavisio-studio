CREATE OR REPLACE FUNCTION public.nvstudio_share_media_allowed(p_token text, p_path text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select case when p_path is null or p_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{64}\.[a-z0-9]{1,8}$' then false
 else coalesce((s->>'status'='ok') and jsonb_path_exists(s->'snapshot', '$.** ? (@ == $ref)', jsonb_build_object('ref','nvmedia:'||p_path)),false) end
 from (select public.nvstudio_get_share(p_token) as s) q;
$function$;

-- The invoker RPC delegates to the existing token-validated share function.
grant execute on function public.nvstudio_get_share(text) to service_role;
revoke all on function public.nvstudio_share_media_allowed(text,text) from public, anon, authenticated;
grant execute on function public.nvstudio_share_media_allowed(text,text) to service_role;
