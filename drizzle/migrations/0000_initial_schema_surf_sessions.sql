-- ============ Roles ============
do $$ begin
  create type public.app_role as enum ('surfer', 'admin');
exception when duplicate_object then null; end $$;

-- ============ spots ============
create table if not exists public.spots (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  city text not null,
  latitude double precision not null,
  longitude double precision not null,
  webcam_url text
);
grant select on public.spots to authenticated;
grant all on public.spots to service_role;
alter table public.spots enable row level security;

-- ============ profiles ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  practice_type text not null default 'surf'
    check (practice_type in ('surf','bodyboard','kitesurf','windsurf','paddle','autre')),
  favorite_spot_id uuid references public.spots(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists profiles_favorite_spot_id_idx on public.profiles (favorite_spot_id);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- ============ user_roles ============
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null default 'surfer',
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;

do $$
begin
  if exists (select 1 from pg_policies where roles && array['public', 'anon']::name[] and concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\(') then
    raise exception 'a policy that calls has_role still applies to anon: add to authenticated before this revoke';
  end if;
end $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- ============ sessions ============
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  spot_id uuid references public.spots(id) on delete set null,
  city text,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_minutes integer check (duration_minutes is null or duration_minutes >= 0),
  status text not null default 'in_progress' check (status in ('in_progress','completed')),
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_id_started_at_idx on public.sessions (user_id, started_at desc);
create index if not exists sessions_spot_id_idx on public.sessions (spot_id);
grant select, insert, update, delete on public.sessions to authenticated;
grant all on public.sessions to service_role;
alter table public.sessions enable row level security;

-- ============ session_reports ============
create table if not exists public.session_reports (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.sessions(id) on delete cascade,
  products text[] not null default '{}',
  swimmers_level text not null default '0' check (swimmers_level in ('0','1-5','6-20','20+')),
  water_users_level text not null default '0' check (water_users_level in ('0','1-5','6-20','20+')),
  boats_fishing_level text not null default '0' check (boats_fishing_level in ('0','1-5','6-20','20+')),
  boats_leisure_level text not null default '0' check (boats_leisure_level in ('0','1-5','6-20','20+')),
  boats_sail_level text not null default '0' check (boats_sail_level in ('0','1-5','6-20','20+')),
  pollution text[] not null default '{}',
  photo_url text,
  comment text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.session_reports to authenticated;
grant all on public.session_reports to service_role;
alter table public.session_reports enable row level security;

-- ============ session_symptoms ============
create table if not exists public.session_symptoms (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.sessions(id) on delete cascade,
  symptoms text[] not null default '{}'
    check (symptoms <@ array['otite','gastro','irritation_peau','aucun']::text[]),
  reported_at timestamptz not null default now()
);
grant select, insert, update, delete on public.session_symptoms to authenticated;
grant all on public.session_symptoms to service_role;
alter table public.session_symptoms enable row level security;

-- ============ user_badges ============
create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  badge_code text not null,
  earned_at timestamptz not null default now(),
  unique (user_id, badge_code)
);
grant select, insert, update, delete on public.user_badges to authenticated;
grant all on public.user_badges to service_role;
alter table public.user_badges enable row level security;

-- ============ Policies ============
create policy "Signed-in users can read spots"
  on public.spots for select to authenticated using (true);

create policy "Users read own profile, admins read all"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Users insert own profile"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy "Users update own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "Users read own roles, admins read all"
  on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "Users read own sessions, admins read all"
  on public.sessions for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Users insert own sessions"
  on public.sessions for insert to authenticated
  with check (user_id = auth.uid());
create policy "Users update own sessions"
  on public.sessions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users delete own sessions"
  on public.sessions for delete to authenticated
  using (user_id = auth.uid());

create policy "Users read own reports, admins read all"
  on public.session_reports for select to authenticated
  using (
    exists (select 1 from public.sessions s where s.id = session_id and s.user_id = auth.uid())
    or public.has_role(auth.uid(), 'admin')
  );
create policy "Users insert own reports"
  on public.session_reports for insert to authenticated
  with check (exists (select 1 from public.sessions s where s.id = session_id and s.user_id = auth.uid()));
create policy "Users update own reports"
  on public.session_reports for update to authenticated
  using (exists (select 1 from public.sessions s where s.id = session_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.sessions s where s.id = session_id and s.user_id = auth.uid()));
create policy "Users delete own reports"
  on public.session_reports for delete to authenticated
  using (exists (select 1 from public.sessions s where s.id = session_id and s.user_id = auth.uid()));

create policy "Users read own symptoms, admins read all"
  on public.session_symptoms for select to authenticated
  using (
    exists (select 1 from public.sessions s where s.id = session_id and s.user_id = auth.uid())
    or public.has_role(auth.uid(), 'admin')
  );
create policy "Users insert own symptoms"
  on public.session_symptoms for insert to authenticated
  with check (exists (select 1 from public.sessions s where s.id = session_id and s.user_id = auth.uid()));
create policy "Users update own symptoms"
  on public.session_symptoms for update to authenticated
  using (exists (select 1 from public.sessions s where s.id = session_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.sessions s where s.id = session_id and s.user_id = auth.uid()));
create policy "Users delete own symptoms"
  on public.session_symptoms for delete to authenticated
  using (exists (select 1 from public.sessions s where s.id = session_id and s.user_id = auth.uid()));

create policy "Users read own badges, admins read all"
  on public.user_badges for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Users insert own badges"
  on public.user_badges for insert to authenticated
  with check (user_id = auth.uid());
create policy "Users update own badges"
  on public.user_badges for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users delete own badges"
  on public.user_badges for delete to authenticated
  using (user_id = auth.uid());

-- ============ Signup trigger: profile + default role ============
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_practice text := new.raw_user_meta_data->>'practice_type';
begin
  if v_practice is null or v_practice not in ('surf','bodyboard','kitesurf','windsurf','paddle','autre') then
    v_practice := 'surf';
  end if;

  insert into public.profiles (id, display_name, practice_type)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1), ''),
    v_practice
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'surfer')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ Seed: starting spots ============
insert into public.spots (name, city, latitude, longitude) values
  ('Biarritz Grande Plage', 'Biarritz', 43.4832, -1.5586),
  ('Biarritz Côte des Basques', 'Biarritz', 43.4775, -1.5675),
  ('Anglet Les Cavaliers', 'Anglet', 43.5230, -1.5290),
  ('Hossegor La Gravière', 'Hossegor', 43.6680, -1.4440),
  ('Lacanau Océan', 'Lacanau', 45.0010, -1.2020),
  ('La Torche', 'Plomeur', 47.8380, -4.3500)
on conflict (name) do nothing;