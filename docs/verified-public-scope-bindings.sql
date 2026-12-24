-- Verified, explicit association of previously delivered public links.
-- This table contains identity metadata only; no publication/revision/HTML is modified.
CREATE TABLE IF NOT EXISTS public.nvstudio_verified_scope_links (
  master_id uuid NOT NULL REFERENCES public.nvstudio_projects(id) ON DELETE CASCADE,
  space_id text NOT NULL CHECK (char_length(space_id) BETWEEN 1 AND 200),
  child_id uuid NOT NULL UNIQUE REFERENCES public.nvstudio_projects(id) ON DELETE CASCADE,
  token_fingerprint text NOT NULL CHECK (length(token_fingerprint)=32),
  initial_revision integer NOT NULL CHECK (initial_revision>0),
  initial_scene_fingerprint text NOT NULL CHECK (length(initial_scene_fingerprint)=32),
  verified_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (master_id,space_id),
  CHECK (master_id<>child_id)
);
ALTER TABLE public.nvstudio_verified_scope_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.nvstudio_verified_scope_links FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.nvstudio_verified_scope_links TO authenticated;
DROP POLICY IF EXISTS nvstudio_verified_scope_links_read ON public.nvstudio_verified_scope_links;
CREATE POLICY nvstudio_verified_scope_links_read ON public.nvstudio_verified_scope_links FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL AND public.nvstudio_can_access(master_id));
-- Read-only, invoker rights and fail-closed. A missing binding is not an error.
CREATE OR REPLACE FUNCTION public.nvstudio_find_bound_public_scope(p_master uuid,p_space text)
RETURNS TABLE(child_project_id uuid,latest_revision integer,latest_master_id text,latest_space_id text,verified_token text)
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=''
AS $f$
DECLARE b public.nvstudio_verified_scope_links%ROWTYPE; matches integer;
BEGIN
  IF p_master IS NULL OR p_space IS NULL OR pg_catalog.char_length(p_space) NOT BETWEEN 1 AND 200 OR auth.uid() IS NULL OR NOT coalesce(public.nvstudio_can_access(p_master),false) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE='42501';
  END IF;
  SELECT * INTO b FROM public.nvstudio_verified_scope_links v WHERE v.master_id=p_master AND v.space_id=p_space;
  IF NOT FOUND THEN RETURN; END IF;
  IF NOT coalesce(public.nvstudio_can_access(b.child_id),false) THEN RAISE EXCEPTION 'verified_link_not_accessible' USING ERRCODE='42501'; END IF;
  RETURN QUERY
  SELECT b.child_id,latest.revision,p_master::text,p_space,p.token
  FROM public.nvstudio_projects m
  JOIN public.nvstudio_projects c ON c.id=b.child_id AND c.owner_id=m.owner_id
  JOIN public.nvstudio_publications p ON p.project_id=c.id AND p.owner_id=m.owner_id AND p.revoked_at IS NULL AND pg_catalog.md5(p.token)=b.token_fingerprint
  JOIN public.nvstudio_revisions original ON original.project_id=c.id AND original.revision=b.initial_revision AND original.owner_id=m.owner_id
  CROSS JOIN LATERAL (
     SELECT r.revision,r.snapshot FROM public.nvstudio_revisions r WHERE r.project_id=c.id AND r.owner_id=m.owner_id ORDER BY r.revision DESC LIMIT 1
  ) latest
  JOIN public.nvstudio_revisions published ON published.project_id=c.id AND published.revision=p.published_revision AND published.owner_id=m.owner_id
  WHERE m.id=p_master
  AND EXISTS (SELECT 1 FROM pg_catalog.jsonb_array_elements(coalesce(m.working->'spaces','[]'::jsonb)) s WHERE s->>'id'=p_space)
  AND (SELECT pg_catalog.md5(coalesce(pg_catalog.string_agg(x->>'id',',' ORDER BY x->>'id'),'')) FROM pg_catalog.jsonb_array_elements(original.snapshot->'scenes') x)=b.initial_scene_fingerprint
  AND (
    (latest.snapshot->'publicScope'->>'masterId'=p_master::text AND latest.snapshot->'publicScope'->>'spaceId'=p_space)
    OR (latest.snapshot->'publicScope' IS NULL AND (SELECT pg_catalog.md5(coalesce(pg_catalog.string_agg(x->>'id',',' ORDER BY x->>'id'),'')) FROM pg_catalog.jsonb_array_elements(latest.snapshot->'scenes') x)=b.initial_scene_fingerprint)
  )
  AND (
    (published.snapshot->'publicScope'->>'masterId'=p_master::text AND published.snapshot->'publicScope'->>'spaceId'=p_space)
    OR (published.snapshot->'publicScope' IS NULL AND (SELECT pg_catalog.md5(coalesce(pg_catalog.string_agg(x->>'id',',' ORDER BY x->>'id'),'')) FROM pg_catalog.jsonb_array_elements(published.snapshot->'scenes') x)=b.initial_scene_fingerprint)
  );
  GET DIAGNOSTICS matches=ROW_COUNT;
  IF matches<>1 THEN RAISE EXCEPTION 'verified_link_changed' USING ERRCODE='22023'; END IF;
END;
$f$;
REVOKE ALL ON FUNCTION public.nvstudio_find_bound_public_scope(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.nvstudio_find_bound_public_scope(uuid,text) TO authenticated;
