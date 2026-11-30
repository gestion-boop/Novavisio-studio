-- Signed public media reader verified in production. Preserve owner/collaborator access.
drop policy if exists nvstudio_media_shared_read on storage.objects;
-- Rollback if a legacy published reader needs emergency recovery:
-- create policy nvstudio_media_shared_read on storage.objects for select to anon, authenticated
-- using (bucket_id = 'nvstudio-media' and public.nvstudio_share_active((storage.foldername(name))[2]));
