-- DRAFT ONLY. No production execution before reviewed local certification.
-- Requires the separately approved NovaAI quota owner allowlist. No seed, no secret, no project data copy.
BEGIN;
DO $$
BEGIN
 IF pg_catalog.to_regclass('novaai_prod_quota_private.owner_configuration') IS NULL OR pg_catalog.to_regclass('public.nvstudio_projects') IS NULL THEN
  RAISE EXCEPTION 'NovaAI quota owner allowlist and NovaStudio projects schema required';
 END IF;
END; $$;
CREATE SCHEMA novaai_memory_private;
REVOKE ALL ON SCHEMA novaai_memory_private FROM PUBLIC, anon, authenticated, service_role;
CREATE FUNCTION novaai_memory_private.is_rule(k text,v text)
RETURNS boolean LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=''
AS $$ SELECT CASE k
 WHEN 'transition' THEN v IN ('soft','instant')
 WHEN 'palette' THEN v IN ('project','bar')
 WHEN 'preview' THEN v='match'
 WHEN 'cross' THEN v='consistent'
 WHEN 'language' THEN v='single-dropdown'
 WHEN 'plan' THEN v='top-center'
 WHEN 'media' THEN v='compress'
 WHEN 'navigation' THEN v='preserve'
 WHEN 'buttons' THEN v='monochrome'
 WHEN 'logo' THEN v='preserve-ratio'
 ELSE false END; $$;
CREATE FUNCTION novaai_memory_private.safe_description(t text)
RETURNS boolean LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=''
AS $$
 SELECT pg_catalog.char_length(t) BETWEEN 1 AND 500
  AND pg_catalog.octet_length(t)<=2000
  AND pg_catalog.btrim(t)=t
  AND t !~ '[[:cntrl:]]'
  AND t ~ '^[[:alnum:] .,:;!?''"()_#%+–—’«»°-]+$'
  AND t !~* '(https?|ftp|file|data|javascript)[[:space:]]*:'
  AND t !~* 'www[.]|[[:alnum:]_-]+[.](fr|com|net|org|io|app|cloud)([^[:alnum:]]|$)'
  AND t !~ '[0-9]{5,}|([+]?33|0)[ .()-]*[1-9]([ .()-]*[0-9]){8}'
  AND t !~* '(^|[^[:alnum:]_])[0-9]{1,4}[[:space:]]+(rue|avenue|boulevard|impasse|chemin|all[ée]e|place|route)([^[:alnum:]_]|$)'
  AND t !~* '(^|[^[:alnum:]_])(iban|bic|rib|mot de passe|api[ _-]?key|token|secret|num[ée]ro de compte|carte bancaire|s[ée]curit[ée] sociale)([^[:alnum:]_]|$)'
  AND t !~* '(^|[^[:alnum:]_])(mme|mlle|monsieur|madame|m[.])[[:space:]]+[[:alpha:]]'
  AND t !~* '(nom|pr[ée]nom|client|adresse|email|courriel|t[ée]l[ée]phone)[[:space:]]*:'
  AND t !~* '[a-z0-9_-]{24,}'
  AND t !~* '(^|[ .,:;!?])(sudo|chmod|curl|wget|powershell|bash)([^[:alnum:]]|$)|(^|[ .,:;!?])rm[[:space:]]+-|(eval|function|alert)[[:space:]]*[(]';
$$;

-- Separate lock row so memory never updates the quota bookkeeping row.
CREATE TABLE novaai_memory_private.owner_locks (
 owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 mutation_serial bigint NOT NULL DEFAULT 0
);
CREATE TABLE novaai_memory_private.rules (
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 scope_id uuid NOT NULL,
 project_id uuid REFERENCES public.nvstudio_projects(id) ON DELETE CASCADE,
 rule_key text NOT NULL,
 rule_value text NOT NULL,
 PRIMARY KEY(owner_id,scope_id,rule_key),
 CHECK ((project_id IS NULL AND scope_id='00000000-0000-0000-0000-000000000000'::uuid)
  OR (project_id IS NOT NULL AND project_id=scope_id AND project_id<>'00000000-0000-0000-0000-000000000000'::uuid)),
 CHECK (novaai_memory_private.is_rule(rule_key,rule_value))
);
CREATE TABLE novaai_memory_private.tickets (
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 scope_id uuid NOT NULL,
 project_id uuid REFERENCES public.nvstudio_projects(id) ON DELETE CASCADE,
 ticket_id uuid NOT NULL CHECK(ticket_id<>'00000000-0000-0000-0000-000000000000'::uuid),
 category text NOT NULL CHECK(category IN ('design','navigation','media','editor','export','sharing','language','accessibility','performance','other')),
 summary text NOT NULL CHECK(summary IN ('unsupported-action','missing-control','incorrect-result','visual-mismatch','workflow-friction','quality-issue')),
 description_technique text NOT NULL CHECK(novaai_memory_private.safe_description(description_technique)),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','treated')),
 result text CHECK(result IN ('implemented','documented','not-supported','duplicate')),
 created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
 updated_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
 PRIMARY KEY(owner_id,ticket_id),
 CHECK ((project_id IS NULL AND scope_id='00000000-0000-0000-0000-000000000000'::uuid)
  OR (project_id IS NOT NULL AND project_id=scope_id AND project_id<>'00000000-0000-0000-0000-000000000000'::uuid)),
 CHECK ((status='pending' AND result IS NULL) OR (status='treated' AND result IS NOT NULL)),
 CHECK(updated_at>=created_at)
);
CREATE INDEX novaai_memory_ticket_scope ON novaai_memory_private.tickets(owner_id,scope_id,created_at);
CREATE INDEX novaai_memory_ticket_project ON novaai_memory_private.tickets(project_id);
CREATE INDEX novaai_memory_rule_project ON novaai_memory_private.rules(project_id);
ALTER TABLE novaai_memory_private.owner_locks ENABLE ROW LEVEL SECURITY;
ALTER TABLE novaai_memory_private.rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE novaai_memory_private.tickets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA novaai_memory_private FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA novaai_memory_private FROM PUBLIC, anon, authenticated, service_role;
-- No direct table grants or policies. Private definer explicitly checks auth.uid,
-- owner allowlist and exact project ownership on every call (never mere collaborator access).
CREATE FUNCTION novaai_memory_private.run(
 p_op text,p_scope text,p_project_id uuid,p_rule_key text,p_rule_value text,
 p_ticket_id uuid,p_category text,p_summary text,p_description_technique text,p_result text,p_confirmed boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $fn$
DECLARE
 v_owner uuid:=auth.uid();
 v_scope_id uuid;
 v_existing novaai_memory_private.tickets%ROWTYPE;
 v_rules jsonb;
 v_tickets jsonb;
BEGIN
 IF v_owner IS NULL OR p_op IS NULL OR p_scope IS NULL THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='NovaAI memory refused';
 END IF;
 -- Share-lock the owner allowlist to prevent rotation/deletion during the RPC.
 -- Its quota counter/serial is never mutated by memory.
 PERFORM 1 FROM novaai_prod_quota_private.owner_configuration o
 WHERE o.singleton AND o.owner_id=v_owner FOR KEY SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='NovaAI memory refused'; END IF;
 IF p_scope='global' AND p_project_id IS NULL THEN
  v_scope_id:='00000000-0000-0000-0000-000000000000'::uuid;
 ELSIF p_scope='project' AND p_project_id IS NOT NULL AND p_project_id<>'00000000-0000-0000-0000-000000000000'::uuid THEN
  PERFORM 1 FROM public.nvstudio_projects p WHERE p.id=p_project_id AND p.owner_id=v_owner FOR KEY SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='NovaAI memory refused'; END IF;
  v_scope_id:=p_project_id;
 ELSE RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='NovaAI memory invalid scope';
 END IF;
 IF p_op IN ('list','list-rules') THEN
  IF p_confirmed IS DISTINCT FROM false OR p_rule_key IS NOT NULL OR p_rule_value IS NOT NULL OR p_ticket_id IS NOT NULL OR p_category IS NOT NULL OR p_summary IS NOT NULL OR p_description_technique IS NOT NULL OR p_result IS NOT NULL THEN
   RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='NovaAI memory invalid operation';
  END IF;
 ELSE
  IF p_confirmed IS DISTINCT FROM true THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='NovaAI memory confirmation required'; END IF;
  INSERT INTO novaai_memory_private.owner_locks(owner_id) VALUES(v_owner) ON CONFLICT(owner_id) DO NOTHING;
  PERFORM 1 FROM novaai_memory_private.owner_locks l WHERE l.owner_id=v_owner FOR UPDATE;
  IF p_op='save-rule' THEN
   IF NOT COALESCE(novaai_memory_private.is_rule(p_rule_key,p_rule_value),false) OR p_ticket_id IS NOT NULL OR p_category IS NOT NULL OR p_summary IS NOT NULL OR p_description_technique IS NOT NULL OR p_result IS NOT NULL THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='NovaAI memory invalid operation';
   END IF;
   INSERT INTO novaai_memory_private.rules(owner_id,scope_id,project_id,rule_key,rule_value)
   VALUES(v_owner,v_scope_id,p_project_id,p_rule_key,p_rule_value)
   ON CONFLICT(owner_id,scope_id,rule_key) DO UPDATE SET rule_value=EXCLUDED.rule_value;
  ELSIF p_op='delete-rule' THEN
   IF p_rule_key IS NULL OR p_rule_key NOT IN ('transition','palette','preview','cross','language','plan','media','navigation','buttons','logo') OR p_rule_value IS NOT NULL OR p_ticket_id IS NOT NULL OR p_category IS NOT NULL OR p_summary IS NOT NULL OR p_description_technique IS NOT NULL OR p_result IS NOT NULL THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='NovaAI memory invalid operation';
   END IF;
   DELETE FROM novaai_memory_private.rules r WHERE r.owner_id=v_owner AND r.scope_id=v_scope_id AND r.rule_key=p_rule_key;
  ELSIF p_op='create-ticket' THEN
   IF p_rule_key IS NOT NULL OR p_rule_value IS NOT NULL OR p_ticket_id IS NULL OR p_ticket_id='00000000-0000-0000-0000-000000000000'::uuid OR p_category IS NULL OR p_category NOT IN ('design','navigation','media','editor','export','sharing','language','accessibility','performance','other') OR p_summary IS NULL OR p_summary NOT IN ('unsupported-action','missing-control','incorrect-result','visual-mismatch','workflow-friction','quality-issue') OR NOT COALESCE(novaai_memory_private.safe_description(p_description_technique),false) OR p_result IS NOT NULL THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='NovaAI memory invalid operation';
   END IF;
   -- Defense in depth: reject exact known project names (frontend filters
   -- client/project names locally too; no names ever returned by this lookup).
   IF EXISTS(SELECT 1 FROM public.nvstudio_projects p WHERE p.owner_id=v_owner AND
      pg_catalog.char_length(pg_catalog.btrim(p.name))>=4 AND
      pg_catalog.strpos(pg_catalog.lower(p_description_technique),pg_catalog.lower(pg_catalog.btrim(p.name)))>0)
   THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='NovaAI memory invalid operation'; END IF;
   SELECT * INTO v_existing FROM novaai_memory_private.tickets t WHERE t.owner_id=v_owner AND t.ticket_id=p_ticket_id;
   IF FOUND THEN
    IF v_existing.scope_id<>v_scope_id OR v_existing.category<>p_category OR v_existing.summary<>p_summary OR v_existing.description_technique<>p_description_technique THEN
     RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='NovaAI ticket conflict';
    END IF; -- exact retry returns existing ticket, even if already treated
   ELSE
    IF (SELECT pg_catalog.count(*) FROM novaai_memory_private.tickets t WHERE t.owner_id=v_owner AND t.scope_id=v_scope_id)>=100
    OR (SELECT pg_catalog.count(*) FROM novaai_memory_private.tickets t WHERE t.owner_id=v_owner)>=1000 THEN
     RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='NovaAI memory limit';
    END IF;
    INSERT INTO novaai_memory_private.tickets(owner_id,scope_id,project_id,ticket_id,category,summary,description_technique,created_at,updated_at)
    VALUES(v_owner,v_scope_id,p_project_id,p_ticket_id,p_category,p_summary,p_description_technique,pg_catalog.statement_timestamp(),pg_catalog.statement_timestamp());
   END IF;
  ELSIF p_op='delete-ticket' OR p_op='treat-ticket' THEN
   IF p_rule_key IS NOT NULL OR p_rule_value IS NOT NULL OR p_ticket_id IS NULL OR p_ticket_id='00000000-0000-0000-0000-000000000000'::uuid OR p_category IS NOT NULL OR p_summary IS NOT NULL OR p_description_technique IS NOT NULL
    OR (p_op='delete-ticket' AND p_result IS NOT NULL) OR (p_op='treat-ticket' AND (p_result IS NULL OR p_result NOT IN ('implemented','documented','not-supported','duplicate'))) THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='NovaAI memory invalid operation';
   END IF;
   IF p_op='delete-ticket' THEN
    DELETE FROM novaai_memory_private.tickets t WHERE t.owner_id=v_owner AND t.scope_id=v_scope_id AND t.ticket_id=p_ticket_id;
   ELSE
    SELECT * INTO v_existing FROM novaai_memory_private.tickets t WHERE t.owner_id=v_owner AND t.scope_id=v_scope_id AND t.ticket_id=p_ticket_id;
    IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='NovaAI memory refused'; END IF;
    IF v_existing.status='treated' AND v_existing.result<>p_result THEN RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='NovaAI ticket conflict'; END IF;
    IF v_existing.status='pending' THEN
     UPDATE novaai_memory_private.tickets t SET status='treated',result=p_result,updated_at=GREATEST(t.updated_at,pg_catalog.clock_timestamp())
     WHERE t.owner_id=v_owner AND t.scope_id=v_scope_id AND t.ticket_id=p_ticket_id;
    END IF;
   END IF;
  ELSE RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='NovaAI memory invalid operation';
  END IF;
  -- Update lock row to force stale repeatable-read/serializable attempts to fail
  -- rather than use outdated ticket counts. This is separate from all quota rows.
  UPDATE novaai_memory_private.owner_locks SET mutation_serial=mutation_serial+1 WHERE owner_id=v_owner;
 END IF;
 SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('key',r.rule_key,'value',r.rule_value) ORDER BY r.rule_key),'[]'::jsonb)
 INTO v_rules FROM novaai_memory_private.rules r WHERE r.owner_id=v_owner AND r.scope_id=v_scope_id;
 IF p_op='list-rules' THEN RETURN pg_catalog.jsonb_build_object('rules',v_rules); END IF;
 SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
   'id',t.ticket_id,'category',t.category,'summary',t.summary,'descriptionTechnique',t.description_technique,'status',t.status,'result',t.result,
   'createdAt',pg_catalog.to_char(t.created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
   'updatedAt',pg_catalog.to_char(t.updated_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
   ORDER BY t.created_at DESC,t.ticket_id),'[]'::jsonb)
 INTO v_tickets FROM novaai_memory_private.tickets t WHERE t.owner_id=v_owner AND t.scope_id=v_scope_id;
 RETURN pg_catalog.jsonb_build_object('rules',v_rules,'tickets',v_tickets);
END;
$fn$;
REVOKE ALL ON FUNCTION novaai_memory_private.run(text,text,uuid,text,text,uuid,text,text,text,text,boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA novaai_memory_private TO authenticated;
GRANT EXECUTE ON FUNCTION novaai_memory_private.run(text,text,uuid,text,text,uuid,text,text,text,text,boolean) TO authenticated;
CREATE FUNCTION public.novaai_memory_v1(
 p_op text,p_scope text,p_project_id uuid,p_rule_key text,p_rule_value text,
 p_ticket_id uuid,p_category text,p_summary text,p_description_technique text,p_result text,p_confirmed boolean)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=''
AS $$ SELECT novaai_memory_private.run(p_op,p_scope,p_project_id,p_rule_key,p_rule_value,p_ticket_id,p_category,p_summary,p_description_technique,p_result,p_confirmed); $$;
REVOKE ALL ON FUNCTION public.novaai_memory_v1(text,text,uuid,text,text,uuid,text,text,text,text,boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.novaai_memory_v1(text,text,uuid,text,text,uuid,text,text,text,text,boolean) TO authenticated;
COMMIT;
