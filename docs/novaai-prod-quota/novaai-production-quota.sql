-- DRAFT ONLY. Do not execute against production without explicit review/approval.
-- Dedicated private quota for NovaAI model calls, separate from nvstudio_ai_usage.
-- No data seeded: the DBA must provision the exact owner UUID. No secret stored.
BEGIN;
CREATE SCHEMA novaai_prod_quota_private;
REVOKE ALL ON SCHEMA novaai_prod_quota_private FROM PUBLIC, anon, authenticated, service_role;
CREATE TABLE novaai_prod_quota_private.owner_configuration (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 owner_id uuid NOT NULL UNIQUE,
 reservation_serial bigint NOT NULL DEFAULT 0
);
CREATE TABLE novaai_prod_quota_private.reservations (
 owner_id uuid NOT NULL,
 day_utc date NOT NULL,
 request_id uuid NOT NULL,
 PRIMARY KEY (owner_id, request_id)
);
CREATE INDEX novaai_prod_reservations_daily ON novaai_prod_quota_private.reservations(owner_id, day_utc);
ALTER TABLE novaai_prod_quota_private.owner_configuration ENABLE ROW LEVEL SECURITY;
ALTER TABLE novaai_prod_quota_private.reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA novaai_prod_quota_private FROM PUBLIC, anon, authenticated, service_role;
-- No table policies: clients cannot read, insert, reset, delete or alter usage.
-- Owner row lock serializes reservations across all serverless instances and concurrent requests.
CREATE FUNCTION novaai_prod_quota_private.reserve(p_request_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
 v_owner uuid := auth.uid();
 v_day date;
BEGIN
 IF v_owner IS NULL OR p_request_id IS NULL THEN
  RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'NovaAI reservation refused';
 END IF;
 PERFORM 1 FROM novaai_prod_quota_private.owner_configuration c
 WHERE c.singleton AND c.owner_id = v_owner
 FOR UPDATE;
 IF NOT FOUND THEN
  RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'NovaAI reservation refused';
 END IF;

 -- Compute day AFTER obtaining the lock; no request-controlled day or limit.
 v_day := (pg_catalog.clock_timestamp() AT TIME ZONE 'UTC')::date;
 IF EXISTS (
  SELECT 1 FROM novaai_prod_quota_private.reservations r
  WHERE r.owner_id = v_owner AND r.request_id = p_request_id
 ) THEN
  RETURN 'duplicate'; -- never replay an upstream call, even on a later UTC day
 END IF;
 IF (
  SELECT pg_catalog.count(*) FROM novaai_prod_quota_private.reservations r
  WHERE r.owner_id = v_owner AND r.day_utc = v_day
 ) >= 8 THEN
  RETURN 'limit';
 END IF;
 -- Write the locked row too: stale repeatable-read/serializable transactions
 -- fail with a serialization error instead of granting against an old count.
 UPDATE novaai_prod_quota_private.owner_configuration
 SET reservation_serial = reservation_serial + 1
 WHERE singleton AND owner_id = v_owner;
 INSERT INTO novaai_prod_quota_private.reservations(owner_id, day_utc, request_id)
 VALUES(v_owner, v_day, p_request_id);
 RETURN 'reserved';
END;
$fn$;
REVOKE ALL ON FUNCTION novaai_prod_quota_private.reserve(uuid) FROM PUBLIC, anon, authenticated, service_role;

-- Expose only an invoker wrapper in the Data API. It performs no table access itself.
-- Authenticated can access the private helper solely because the wrapper delegates;
-- owner JWT must match before the helper grants a reservation. The owner can consume its own budget but cannot increase/reset it or call the model directly.
GRANT USAGE ON SCHEMA novaai_prod_quota_private TO authenticated;
GRANT EXECUTE ON FUNCTION novaai_prod_quota_private.reserve(uuid) TO authenticated;
CREATE FUNCTION public.novaai_prod_reserve_v1(p_request_id uuid)
RETURNS text
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $fn$
 SELECT novaai_prod_quota_private.reserve(p_request_id);
$fn$;
REVOKE ALL ON FUNCTION public.novaai_prod_reserve_v1(uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.novaai_prod_reserve_v1(uuid) TO authenticated;
COMMIT;
-- Provisioning is a separate DBA step after approval:
-- INSERT INTO novaai_prod_quota_private.owner_configuration(singleton,owner_id)
-- VALUES (true, '<exact-owner-uuid>');
-- Never store this provisioning statement with real values in Git.
