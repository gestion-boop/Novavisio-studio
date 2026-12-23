-- DRAFT ONLY. Execute separately, outside a transaction, after approval.
CREATE INDEX CONCURRENTLY IF NOT EXISTS nvstudio_revisions_scope_lookup ON public.nvstudio_revisions ((snapshot->'publicScope'->>'masterId'),(snapshot->'publicScope'->>'spaceId'),project_id) WHERE snapshot ? 'publicScope';
