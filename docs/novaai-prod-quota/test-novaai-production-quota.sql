-- Disposable LOCAL database only, after applying DRAFT migration locally.
-- Never run in production. Entire fixture and assertions roll back.
BEGIN;
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM novaai_prod_quota_private.owner_configuration)
 OR EXISTS (SELECT 1 FROM novaai_prod_quota_private.reservations) THEN
  RAISE EXCEPTION 'Quota test requires empty disposable quota tables';
 END IF;
 IF pg_catalog.has_table_privilege('authenticated','novaai_prod_quota_private.owner_configuration','SELECT')
 OR pg_catalog.has_table_privilege('authenticated','novaai_prod_quota_private.reservations','SELECT,INSERT,UPDATE,DELETE')
 OR pg_catalog.has_table_privilege('anon','novaai_prod_quota_private.reservations','SELECT,INSERT,UPDATE,DELETE')
 OR pg_catalog.has_function_privilege('anon','public.novaai_prod_reserve_v1(uuid)','EXECUTE') THEN
  RAISE EXCEPTION 'Unsafe grants';
 END IF;
END; $$;
-- Synthetic account only, no actual account or credential.
SELECT pg_catalog.set_config('request.jwt.claim.sub','11111111-2222-4333-8444-555555555555',true);
SELECT pg_catalog.set_config('request.jwt.claims','{"sub":"11111111-2222-4333-8444-555555555555","role":"authenticated"}',true);
DO $$
BEGIN
 BEGIN
  PERFORM public.novaai_prod_reserve_v1('12345678-9999-4234-8234-123456789abc');
  RAISE EXCEPTION 'No-config reservation unexpectedly granted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END; $$;
INSERT INTO novaai_prod_quota_private.owner_configuration(owner_id)
VALUES ('11111111-2222-4333-8444-555555555555');
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_id uuid; i integer;
BEGIN
 IF public.novaai_prod_reserve_v1('12345678-9999-4234-8234-123456789abc') <> 'reserved'
 THEN RAISE EXCEPTION 'Valid owner not reserved'; END IF;
 IF public.novaai_prod_reserve_v1('12345678-9999-4234-8234-123456789abc') <> 'duplicate'
 THEN RAISE EXCEPTION 'Duplicate unexpectedly granted'; END IF;
 FOR i IN 1..7 LOOP
  v_id := ('12345678-9999-4234-8234-'||pg_catalog.lpad(i::text,12,'0'))::uuid;
  IF public.novaai_prod_reserve_v1(v_id) <> 'reserved' THEN RAISE EXCEPTION 'Quota grant % failed',i; END IF;
 END LOOP;
 v_id := '12345678-9999-4234-8234-000000000008';
 IF public.novaai_prod_reserve_v1(v_id) <> 'limit' THEN RAISE EXCEPTION 'Ninth granted'; END IF;
 -- Account spoofing: request already used by original owner, JWT different.
 PERFORM pg_catalog.set_config('request.jwt.claim.sub','21111111-2222-4333-8444-555555555555',true);
 PERFORM pg_catalog.set_config('request.jwt.claims','{"sub":"21111111-2222-4333-8444-555555555555","role":"authenticated"}',true);
 BEGIN
  PERFORM public.novaai_prod_reserve_v1('12345678-9999-4234-8234-123456789abc');
  RAISE EXCEPTION 'Wrong owner granted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END; $$;
RESET ROLE;
DO $$
BEGIN
 IF (SELECT pg_catalog.count(*) FROM novaai_prod_quota_private.reservations) <> 8 THEN
  RAISE EXCEPTION 'Unexpected reservation count';
 END IF;
 IF (SELECT reservation_serial FROM novaai_prod_quota_private.owner_configuration WHERE singleton) <> 8 THEN
  RAISE EXCEPTION 'Unexpected serialization counter';
 END IF;
END; $$;
-- Model a previous UTC day ONLY in this disposable fixture.
UPDATE novaai_prod_quota_private.reservations SET day_utc=day_utc-1;
SET LOCAL ROLE authenticated;
SELECT pg_catalog.set_config('request.jwt.claim.sub','11111111-2222-4333-8444-555555555555',true);
SELECT pg_catalog.set_config('request.jwt.claims','{"sub":"11111111-2222-4333-8444-555555555555","role":"authenticated"}',true);
DO $$
BEGIN
 IF public.novaai_prod_reserve_v1('12345678-9999-4234-8234-123456789abc') <> 'duplicate'
 THEN RAISE EXCEPTION 'Cross-day duplicate unexpectedly granted'; END IF;
 IF public.novaai_prod_reserve_v1('12345678-9999-4234-8234-000000000008') <> 'reserved'
 THEN RAISE EXCEPTION 'New day not reopened'; END IF;
END; $$;
RESET ROLE;
ROLLBACK;
