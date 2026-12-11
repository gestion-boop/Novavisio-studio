-- Keep legacy authenticated Agent reads unchanged. All new fields live in
-- owner-only tables; they cannot leak through the legacy shared view/SELECT policy.
begin;

create table public.nvstudio_agencies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  address text not null default '' check (char_length(address) <= 300),
  region text not null default '' check (char_length(region) <= 100),
  logo_url text not null default '' check (char_length(logo_url) <= 2048 and (logo_url = '' or logo_url ~* '^https://[^[:space:]]+$')),
  updated_at timestamptz not null default now(),
  unique (owner_id, id)
);

alter table public.nvstudio_agencies enable row level security;
revoke all on public.nvstudio_agencies from public, anon, authenticated;
grant select, insert, update, delete on public.nvstudio_agencies to authenticated;
create policy nvstudio_agencies_owner on public.nvstudio_agencies for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

alter table public.nvstudio_agents
  add constraint nvstudio_agents_owner_agent_key unique (owner_id, id);

create table public.nvstudio_agent_details (
  agent_id uuid primary key,
  owner_id uuid not null default auth.uid(),
  agency_id uuid,
  email text not null default '' check (char_length(email) <= 254),
  card_url text not null default '' check (char_length(card_url) <= 2048 and (card_url = '' or card_url ~* '^https://[^[:space:]]+$')),
  foreign key (owner_id, agent_id) references public.nvstudio_agents(owner_id, id) on delete cascade,
  foreign key (owner_id, agency_id) references public.nvstudio_agencies(owner_id, id) on delete set null (agency_id)
);
alter table public.nvstudio_agent_details enable row level security;
revoke all on public.nvstudio_agent_details from public, anon, authenticated;
grant select, insert, update, delete on public.nvstudio_agent_details to authenticated;
create policy nvstudio_agent_details_owner on public.nvstudio_agent_details for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create index nvstudio_agent_details_owner_agency_idx on public.nvstudio_agent_details(owner_id, agency_id);

-- Update the legacy row and private details atomically, as the calling user.
create function public.nvstudio_save_agent_directory(
  p_agent_id uuid, p_first_name text, p_last_name text, p_phone text, p_info_url text,
  p_intro_url text, p_agency_id uuid, p_email text, p_card_url text
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_id uuid;
begin
  if v_owner is null then raise insufficient_privilege using message = 'Authentification requise.'; end if;
  if char_length(btrim(p_first_name) || btrim(p_last_name)) = 0 then
    raise check_violation using message = 'Saisis un nom ou un prénom.';
  end if;
  if p_agent_id is null then
    insert into public.nvstudio_agents(owner_id, first_name, last_name, phone, info_url, intro_url)
    values (v_owner, left(btrim(p_first_name),80), left(btrim(p_last_name),80),
      left(btrim(p_phone),40), left(btrim(p_info_url),2048), left(btrim(p_intro_url),2048))
    returning id into v_id;
  else
    update public.nvstudio_agents
      set first_name = left(btrim(p_first_name),80), last_name = left(btrim(p_last_name),80),
        phone = left(btrim(p_phone),40), info_url = left(btrim(p_info_url),2048),
        intro_url = left(btrim(p_intro_url),2048), updated_at = clock_timestamp()
      where id = p_agent_id and owner_id = v_owner returning id into v_id;
    if v_id is null then raise insufficient_privilege using message = 'Cet agent ne t’appartient pas.'; end if;
  end if;
  insert into public.nvstudio_agent_details as details(agent_id, owner_id, agency_id, email, card_url)
    values (v_id, v_owner, p_agency_id, btrim(p_email), btrim(p_card_url))
  on conflict (agent_id) do update set agency_id = excluded.agency_id, email = excluded.email, card_url = excluded.card_url
    where details.owner_id = v_owner;
  return v_id;
end;
$$;
revoke all on function public.nvstudio_save_agent_directory(uuid,text,text,text,text,text,uuid,text,text) from public, anon, authenticated;
grant execute on function public.nvstudio_save_agent_directory(uuid,text,text,text,text,text,uuid,text,text) to authenticated;
commit;
