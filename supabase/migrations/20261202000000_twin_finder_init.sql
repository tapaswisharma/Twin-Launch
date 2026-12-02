-- Twin Finder: initial schema
-- Privacy by design:
--   * No screenshots are ever stored (there is no column for them).
--   * Emails live only in Supabase's auth.users table and are never exposed.
--   * Other users are only reachable through get_discovery_candidates(), which
--     returns public matching fields for people who explicitly opted in.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- profiles: one row per account, public-facing identity (a nickname only)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  public_id     uuid not null unique default gen_random_uuid(), -- shared with other users instead of the auth id
  display_name  text not null default 'Anonymous listener'
                check (char_length(display_name) between 1 and 40),
  avatar_url    text check (avatar_url is null or avatar_url ~ '^https://'),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- music_profiles: the confirmed Music DNA input (one per user)
-- artists / tracks are jsonb arrays: [{ "name": "...", "rank": 1 }]
-- and [{ "title": "...", "artist": "...", "rank": 1 }]
-- ---------------------------------------------------------------------------
create table if not exists public.music_profiles (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null unique references public.profiles (id) on delete cascade,
  wrapped_year  smallint check (wrapped_year is null or wrapped_year between 2015 and 2100),
  artists       jsonb not null default '[]'::jsonb
                check (jsonb_typeof(artists) = 'array' and jsonb_array_length(artists) <= 50),
  tracks        jsonb not null default '[]'::jsonb
                check (jsonb_typeof(tracks) = 'array' and jsonb_array_length(tracks) <= 50),
  genres        jsonb not null default '[]'::jsonb
                check (jsonb_typeof(genres) = 'array' and jsonb_array_length(genres) <= 50),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- match_preferences: explicit, revocable consent to be discoverable
-- ---------------------------------------------------------------------------
create table if not exists public.match_preferences (
  user_id            uuid primary key references public.profiles (id) on delete cascade,
  discovery_enabled  boolean not null default false,
  consented_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists match_preferences_discovery_idx
  on public.match_preferences (user_id) where discovery_enabled;
create index if not exists music_profiles_updated_idx on public.music_profiles (updated_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists music_profiles_updated_at on public.music_profiles;
create trigger music_profiles_updated_at before update on public.music_profiles
  for each row execute function public.set_updated_at();
drop trigger if exists match_preferences_updated_at on public.match_preferences;
create trigger match_preferences_updated_at before update on public.match_preferences
  for each row execute function public.set_updated_at();

-- Create a profile + preferences row (discovery OFF) for every new account.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  insert into public.match_preferences (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security: every table is private to its owner.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.music_profiles enable row level security;
alter table public.match_preferences enable row level security;

drop policy if exists "profiles: owner can read" on public.profiles;
create policy "profiles: owner can read" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "profiles: owner can insert" on public.profiles;
create policy "profiles: owner can insert" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "profiles: owner can update" on public.profiles;
create policy "profiles: owner can update" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "music: owner can read" on public.music_profiles;
create policy "music: owner can read" on public.music_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "music: owner can insert" on public.music_profiles;
create policy "music: owner can insert" on public.music_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "music: owner can update" on public.music_profiles;
create policy "music: owner can update" on public.music_profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "music: owner can delete" on public.music_profiles;
create policy "music: owner can delete" on public.music_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "prefs: owner can read" on public.match_preferences;
create policy "prefs: owner can read" on public.match_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "prefs: owner can insert" on public.match_preferences;
create policy "prefs: owner can insert" on public.match_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "prefs: owner can update" on public.match_preferences;
create policy "prefs: owner can update" on public.match_preferences
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Anonymous visitors get nothing.
revoke all on public.profiles, public.music_profiles, public.match_preferences from anon;

-- ---------------------------------------------------------------------------
-- Discovery: the ONLY way to see other people's data.
-- Returns public matching fields for opted-in users, and only to callers who
-- are themselves opted in (reciprocity). Never returns emails or auth ids.
-- ---------------------------------------------------------------------------
create or replace function public.get_discovery_candidates(max_rows integer default 500)
returns table (
  public_id     uuid,
  display_name  text,
  wrapped_year  smallint,
  artists       jsonb,
  tracks        jsonb,
  genres        jsonb,
  updated_at    timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.match_preferences mp where mp.user_id = me and mp.discovery_enabled
  ) then
    return; -- not opted in: no results
  end if;
  return query
    select p.public_id, p.display_name, m.wrapped_year, m.artists, m.tracks, m.genres, m.updated_at
    from public.match_preferences mp
    join public.profiles p on p.id = mp.user_id
    join public.music_profiles m on m.user_id = mp.user_id
    where mp.discovery_enabled
      and mp.user_id <> me
    order by m.updated_at desc
    limit least(greatest(max_rows, 1), 1000);
end $$;

revoke all on function public.get_discovery_candidates(integer) from public, anon;
grant execute on function public.get_discovery_candidates(integer) to authenticated;

-- Number of opted-in profiles (a real count, never fabricated).
create or replace function public.get_community_size()
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer
  from public.match_preferences mp
  join public.music_profiles m on m.user_id = mp.user_id
  where mp.discovery_enabled;
$$;
revoke all on function public.get_community_size() from public, anon;
grant execute on function public.get_community_size() to authenticated;

-- Let a signed-in user permanently delete their own account and all data.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  delete from auth.users where id = me; -- cascades to profiles, music_profiles, match_preferences
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
