create table if not exists nvstudio_internal.media_rate_slots (
 slot bigint primary key,
 attempts integer not null check (attempts >= 0)
);
alter table nvstudio_internal.media_rate_slots enable row level security;
revoke all on nvstudio_internal.media_rate_slots from public, anon, authenticated, service_role;
create or replace function public.nvstudio_media_rate_allow()
returns boolean language plpgsql security definer set search_path = '' as $$
declare s bigint := floor(extract(epoch from clock_timestamp())/60)::bigint; n integer;
begin
 insert into nvstudio_internal.media_rate_slots as r(slot,attempts) values(s,1)
 on conflict(slot) do update set attempts=least(r.attempts+1,6001)
 returning attempts into n;
 if n=1 then delete from nvstudio_internal.media_rate_slots where slot<s-2; end if;
 return n<=6000;
end;
$$;
revoke all on function public.nvstudio_media_rate_allow() from public, anon, authenticated;
grant execute on function public.nvstudio_media_rate_allow() to service_role;
