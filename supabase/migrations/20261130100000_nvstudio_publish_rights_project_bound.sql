-- NovaVisio Studio — DROIT DE PUBLICATION + liens publics liés au PROJET (et non à la personne qui les crée).
-- Migration ADDITIVE et idempotente (aucune donnée supprimée).
--
-- Problème corrigé : une personne qui a « la main » (ou un administrateur) sans être propriétaire obtenait
-- « new row violates row-level security policy for table nvstudio_revisions » en créant un lien public,
-- car seule la personne propriétaire pouvait enregistrer une révision.
--
-- Nouvelles règles :
--  * Peut publier (nvstudio_can_publish) : le propriétaire, un administrateur du projet, un participant à qui le droit
--    « publier » a été donné (nvstudio_members.can_publish), ou le titulaire de la main (règle existante).
--  * Une révision enregistrée pour publier appartient toujours au PROJET (owner_id = propriétaire du projet), jamais à la personne qui clique.
--  * Les liens à durée limitée aussi : ils sont rattachés au projet, visibles et révocables par toutes les personnes qui peuvent publier.
--  * Les personnes qui peuvent publier n'ont pas besoin d'avoir « la main » pour publier (la sauvegarde de la copie de travail, elle,
--    reste réservée au titulaire de la main).
begin;

alter table public.nvstudio_members add column if not exists can_publish boolean not null default false;

create or replace function public.nvstudio_can_publish(p_project uuid)
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.nvstudio_projects p where p.id = p_project and p.owner_id = auth.uid())
      or exists (
           select 1 from public.nvstudio_members m
            where m.project_id = p_project
              and lower(m.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
              and (m.can_publish or m.role = 'admin')
         )
      or exists (
           select 1
             from public.nvstudio_write_control w
             join public.nvstudio_members m on m.project_id = w.project_id and lower(m.email) = lower(w.holder_email)
            where w.project_id = p_project
              and w.holder_email is not null
              and lower(w.holder_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
         );
$$;
revoke all on function public.nvstudio_can_publish(uuid) from public, anon;
grant execute on function public.nvstudio_can_publish(uuid) to authenticated;

-- Le verrou « la main » laisse passer une publication explicitement autorisée (positionnée seulement dans les fonctions ci-dessous).
create or replace function nvstudio_internal.write_guard() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_table_name = 'nvstudio_projects' then perform nvstudio_internal.assert_write(new.id);
  elsif tg_table_name in ('nvstudio_revisions', 'nvstudio_publications')
        and coalesce(current_setting('nvstudio.publish_bypass', true), '') = 'on' then
    null;
  else perform nvstudio_internal.assert_write(new.project_id); end if;
  return new;
end;
$$;

-- Enregistre une révision (pour publier ou créer un lien) au nom du PROJET.
create or replace function public.nvstudio_add_revision(p_project uuid, p_revision integer, p_name text, p_snapshot jsonb)
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_owner uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.nvstudio_can_publish(p_project) then raise exception 'not_owner'; end if;
  if p_snapshot is null or jsonb_typeof(p_snapshot) <> 'object' then raise exception 'invalid_snapshot'; end if;
  select owner_id into v_owner from public.nvstudio_projects where id = p_project;
  if v_owner is null then raise exception 'unknown_project'; end if;
  perform set_config('nvstudio.publish_bypass', 'on', true);
  insert into public.nvstudio_revisions(project_id, owner_id, revision, name, snapshot)
  values (p_project, v_owner, p_revision, left(coalesce(nullif(p_name, ''), 'Visite'), 200), p_snapshot);
  return p_revision;
end;
$$;
revoke all on function public.nvstudio_add_revision(uuid, integer, text, jsonb) from public, anon;
grant execute on function public.nvstudio_add_revision(uuid, integer, text, jsonb) to authenticated;

-- Publication permanente : un seul lien par projet (déjà garanti par la clé du projet), rattaché au projet.
create or replace function public.nvstudio_publish(p_project uuid, p_revision integer)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid   uuid := auth.uid();
  v_owner uuid;
  v_row   public.nvstudio_publications;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if not public.nvstudio_can_publish(p_project) then raise exception 'not_owner'; end if;
  if not exists (select 1 from public.nvstudio_revisions r where r.project_id = p_project and r.revision = p_revision)
    then raise exception 'unknown_revision'; end if;
  select owner_id into v_owner from public.nvstudio_projects where id = p_project;
  perform set_config('nvstudio.publish_bypass', 'on', true);
  insert into public.nvstudio_publications (project_id, owner_id, published_revision)
  values (p_project, v_owner, p_revision)
  on conflict (project_id) do update
     set published_revision = excluded.published_revision, published_at = now(), revoked_at = null
  returning * into v_row;
  return jsonb_build_object('token', v_row.token, 'published_at', v_row.published_at, 'revision', v_row.published_revision);
end;
$$;

-- Lien à durée limitée : rattaché au projet (propriétaire du projet), créé par toute personne qui peut publier.
create or replace function public.nvstudio_create_share(p_project uuid, p_revision integer, p_days integer)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_row public.nvstudio_shares;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if p_days is null or p_days not in (3, 5, 7, 10) then raise exception 'invalid_duration'; end if;
  if not public.nvstudio_can_publish(p_project) then raise exception 'not_owner'; end if;
  if not exists (select 1 from public.nvstudio_revisions r where r.project_id = p_project and r.revision = p_revision)
    then raise exception 'unknown_revision'; end if;
  select owner_id into v_owner from public.nvstudio_projects where id = p_project;
  insert into public.nvstudio_shares (project_id, revision, owner_id, days, expires_at)
  values (p_project, p_revision, v_owner, p_days, now() + make_interval(days => p_days))
  returning * into v_row;
  return jsonb_build_object('id', v_row.id, 'token', v_row.token, 'expires_at', v_row.expires_at);
end;
$$;

create or replace function public.nvstudio_revoke_share(p_share uuid)
returns void
language sql security definer set search_path = public, pg_temp as $$
  update public.nvstudio_shares s
     set revoked_at = now()
   where s.id = p_share and s.revoked_at is null and public.nvstudio_can_publish(s.project_id);
$$;

drop policy if exists nvstudio_shares_select on public.nvstudio_shares;
create policy nvstudio_shares_select on public.nvstudio_shares
  for select to authenticated using (owner_id = auth.uid() or public.nvstudio_can_publish(project_id));

-- Donner / retirer le droit de publier (réservé aux administrateurs et au propriétaire).
create or replace function public.nvstudio_set_member_publish(p_project uuid, p_email text, p_can_publish boolean)
returns jsonb
language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.nvstudio_can_access(p_project) then raise exception 'unknown_project'; end if;
  if not nvstudio_internal.is_admin(p_project) then raise exception 'not_admin'; end if;
  update public.nvstudio_members set can_publish = coalesce(p_can_publish, false)
   where project_id = p_project and email = lower(btrim(p_email));
  if not found then raise exception 'write_control_not_participant'; end if;
  return nvstudio_internal.write_state(p_project);
end;
$$;
revoke all on function public.nvstudio_set_member_publish(uuid, text, boolean) from public, anon;
grant execute on function public.nvstudio_set_member_publish(uuid, text, boolean) to authenticated;

commit;
