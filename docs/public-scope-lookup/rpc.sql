-- DRAFT ONLY. Invoker obeys existing revision RLS; no data updates.
CREATE FUNCTION public.nvstudio_find_public_scope(p_master uuid,p_space text)
RETURNS TABLE(child_project_id uuid,latest_revision integer,latest_master_id text,latest_space_id text)
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = '' AS $$
BEGIN
 IF p_master IS NULL OR p_space IS NULL OR pg_catalog.char_length(p_space) NOT BETWEEN 1 AND 200 OR auth.uid() IS NULL OR NOT coalesce(public.nvstudio_can_access(p_master),false) THEN
   RAISE EXCEPTION 'not_authorized' USING ERRCODE='42501';
 END IF;
 RETURN QUERY WITH matches AS MATERIALIZED(
   SELECT DISTINCT r.project_id FROM public.nvstudio_revisions r
   WHERE r.snapshot ? 'publicScope' AND r.snapshot->'publicScope'->>'masterId'=p_master::text AND r.snapshot->'publicScope'->>'spaceId'=p_space LIMIT 2
 ) SELECT m.project_id,latest.revision,latest.snapshot->'publicScope'->>'masterId',latest.snapshot->'publicScope'->>'spaceId'
 FROM matches m CROSS JOIN LATERAL (SELECT r.revision,r.snapshot FROM public.nvstudio_revisions r WHERE r.project_id=m.project_id ORDER BY r.revision DESC LIMIT 1) latest;
END; $$;
REVOKE ALL ON FUNCTION public.nvstudio_find_public_scope(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.nvstudio_find_public_scope(uuid,text) TO authenticated;
