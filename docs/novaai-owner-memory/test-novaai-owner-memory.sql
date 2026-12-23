-- DISPOSABLE LOCAL Supabase only; quota draft + memory draft must be installed locally.
-- Never run production. Fixtures rolled back. Existing real owner/records => abort.
BEGIN;
DO $$
BEGIN
 IF EXISTS(SELECT 1 FROM novaai_prod_quota_private.owner_configuration)
 OR EXISTS(SELECT 1 FROM novaai_memory_private.owner_locks)
 OR EXISTS(SELECT 1 FROM novaai_memory_private.rules)
 OR EXISTS(SELECT 1 FROM novaai_memory_private.tickets)
 THEN RAISE EXCEPTION 'Memory test requires empty disposable private tables'; END IF;
 IF pg_catalog.has_table_privilege('authenticated','novaai_memory_private.rules','SELECT,INSERT,UPDATE,DELETE')
 OR pg_catalog.has_table_privilege('authenticated','novaai_memory_private.tickets','SELECT,INSERT,UPDATE,DELETE')
 OR pg_catalog.has_table_privilege('authenticated','novaai_memory_private.owner_locks','SELECT,INSERT,UPDATE,DELETE')
 OR pg_catalog.has_table_privilege('anon','novaai_memory_private.tickets','SELECT,INSERT,UPDATE,DELETE')
 OR pg_catalog.has_function_privilege('anon','public.novaai_memory_v1(text,text,uuid,text,text,uuid,text,text,text,text,boolean)','EXECUTE')
 THEN RAISE EXCEPTION 'Unsafe grants'; END IF;
END; $$;
-- Synthetic auth users and projects in local test fixture only.
INSERT INTO auth.users(id,email,aud,role,created_at,updated_at)
VALUES ('11111111-2222-4333-8444-555555555555','nova-owner-fixture@example.invalid','authenticated','authenticated',now(),now()),
       ('21111111-2222-4333-8444-555555555555','nova-other-fixture@example.invalid','authenticated','authenticated',now(),now());
INSERT INTO public.nvstudio_projects(id,owner_id,name)
VALUES ('31111111-2222-4333-8444-555555555555','11111111-2222-4333-8444-555555555555','Fixture confidentielle Alpha'),
       ('32111111-2222-4333-8444-555555555555','21111111-2222-4333-8444-555555555555','Fixture autre propriétaire');
INSERT INTO novaai_prod_quota_private.owner_configuration(owner_id)
VALUES ('11111111-2222-4333-8444-555555555555');
SET LOCAL ROLE authenticated;
SELECT pg_catalog.set_config('request.jwt.claim.sub','11111111-2222-4333-8444-555555555555',true);
SELECT pg_catalog.set_config('request.jwt.claims','{"sub":"11111111-2222-4333-8444-555555555555","role":"authenticated"}',true);
DO $$
DECLARE
 v jsonb;
 p uuid:='31111111-2222-4333-8444-555555555555';
 t uuid:='41111111-2222-4333-8444-555555555555';
BEGIN
 v:=public.novaai_memory_v1('list','global',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,false);
 IF v<>'{"rules":[],"tickets":[]}'::jsonb THEN RAISE EXCEPTION 'Initial list mismatch'; END IF;
 BEGIN
  PERFORM public.novaai_memory_v1('save-rule','global',NULL,'transition','soft',NULL,NULL,NULL,NULL,NULL,false);
  RAISE EXCEPTION 'Missing confirmation accepted';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN
  PERFORM public.novaai_memory_v1('save-rule','global',NULL,'publish','always',NULL,NULL,NULL,NULL,NULL,true);
  RAISE EXCEPTION 'Unknown rule accepted';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 v:=public.novaai_memory_v1('save-rule','global',NULL,'transition','soft',NULL,NULL,NULL,NULL,NULL,true);
 IF v->'rules'<>'[{"key":"transition","value":"soft"}]'::jsonb THEN RAISE EXCEPTION 'Global rule absent'; END IF;
 v:=public.novaai_memory_v1('save-rule','project',p,'transition','instant',NULL,NULL,NULL,NULL,NULL,true);
 IF v->'rules'<>'[{"key":"transition","value":"instant"}]'::jsonb THEN RAISE EXCEPTION 'Project rule absent'; END IF;
 v:=public.novaai_memory_v1('list','global',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,false);
 IF v->'rules'<>'[{"key":"transition","value":"soft"}]'::jsonb THEN RAISE EXCEPTION 'Global rule overwritten'; END IF;
 BEGIN
  PERFORM public.novaai_memory_v1('list','project','32111111-2222-4333-8444-555555555555',NULL,NULL,NULL,NULL,NULL,NULL,NULL,false);
  RAISE EXCEPTION 'Other owner project leaked';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM public.novaai_memory_v1('create-ticket','project',p,NULL,NULL,t,'editor','missing-control','Contacter user@example.invalid',NULL,true);
  RAISE EXCEPTION 'Private data accepted';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN
  PERFORM public.novaai_memory_v1('create-ticket','project',p,NULL,NULL,t,'editor','missing-control','Fixture confidentielle Alpha devrait changer.',NULL,true);
  RAISE EXCEPTION 'Known project name accepted';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 v:=public.novaai_memory_v1('create-ticket','project',p,NULL,NULL,t,'editor','missing-control','Le bouton doit rester visible.',NULL,true);
 IF pg_catalog.jsonb_array_length(v->'tickets')<>1 OR v->'tickets'->0->>'status'<>'pending' THEN RAISE EXCEPTION 'Feedback missing'; END IF;
 v:=public.novaai_memory_v1('create-ticket','project',p,NULL,NULL,t,'editor','missing-control','Le bouton doit rester visible.',NULL,true);
 IF pg_catalog.jsonb_array_length(v->'tickets')<>1 THEN RAISE EXCEPTION 'Duplicate feedback created'; END IF;
 BEGIN
  PERFORM public.novaai_memory_v1('create-ticket','global',NULL,NULL,NULL,t,'editor','missing-control','Le bouton doit rester visible.',NULL,true);
  RAISE EXCEPTION 'Cross-scope replay accepted';
 EXCEPTION WHEN unique_violation THEN NULL; END;
 v:=public.novaai_memory_v1('list-rules','project',p,NULL,NULL,NULL,NULL,NULL,NULL,NULL,false);
 IF v ? 'tickets' OR v->'rules'<>'[{"key":"transition","value":"instant"}]'::jsonb THEN RAISE EXCEPTION 'Rules-only read leaked tickets'; END IF;
 v:=public.novaai_memory_v1('treat-ticket','project',p,NULL,NULL,t,NULL,NULL,NULL,'documented',true);
 IF v->'tickets'->0->>'status'<>'treated' OR v->'tickets'->0->>'result'<>'documented' THEN RAISE EXCEPTION 'Treatment missing'; END IF;
 BEGIN
  PERFORM public.novaai_memory_v1('treat-ticket','project',p,NULL,NULL,t,NULL,NULL,NULL,'implemented',true);
  RAISE EXCEPTION 'Treated result overwritten silently';
 EXCEPTION WHEN unique_violation THEN NULL; END;
 v:=public.novaai_memory_v1('delete-ticket','project',p,NULL,NULL,t,NULL,NULL,NULL,NULL,true);
 IF v->'tickets'<>'[]'::jsonb THEN RAISE EXCEPTION 'Ticket not deleted'; END IF;
 v:=public.novaai_memory_v1('delete-rule','project',p,'transition',NULL,NULL,NULL,NULL,NULL,NULL,true);
 IF v->'rules'<>'[]'::jsonb THEN RAISE EXCEPTION 'Rule not deleted'; END IF;
 PERFORM pg_catalog.set_config('request.jwt.claim.sub','21111111-2222-4333-8444-555555555555',true);
 PERFORM pg_catalog.set_config('request.jwt.claims','{"sub":"21111111-2222-4333-8444-555555555555","role":"authenticated"}',true);
 BEGIN
  PERFORM public.novaai_memory_v1('list','global',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,false);
  RAISE EXCEPTION 'Non-owner authorized';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END; $$;
RESET ROLE;
DO $$
BEGIN
 IF (SELECT reservation_serial FROM novaai_prod_quota_private.owner_configuration WHERE singleton)<>0 OR EXISTS(SELECT 1 FROM novaai_prod_quota_private.reservations) THEN
  RAISE EXCEPTION 'Memory changed quota';
 END IF;
END; $$;
ROLLBACK;
