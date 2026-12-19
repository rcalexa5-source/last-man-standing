-- Last Man Standing schema (Supabase / Postgres)

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default '',
  phone text,
  created_at timestamptz not null default now()
);

-- A season of a real-world competition, e.g. Premier League 2026/27 or NFL 2027.
create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  sport text not null check (sport in ('soccer', 'nfl')),
  name text not null,
  season text not null,
  round_label text not null default 'Gameweek',
  provider text not null default 'manual',        -- 'football-data' | 'manual'
  provider_code text,                              -- e.g. 'PL'
  active boolean not null default true,
  unique (provider, provider_code, season)
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  sport text not null,
  name text not null,
  short_name text not null,
  color text not null default '#444444',
  external_id text,
  unique (sport, external_id)
);

create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions on delete cascade,
  number int not null,
  deadline timestamptz,                            -- first kick-off; picks lock here
  settled_at timestamptz,
  unique (competition_id, number)
);

create table public.fixtures (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds on delete cascade,
  home_team_id uuid not null references public.teams,
  away_team_id uuid not null references public.teams,
  kickoff timestamptz not null,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'live', 'final', 'postponed', 'cancelled')),
  home_score int,
  away_score int,
  external_id text unique
);

create table public.leagues (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions,
  owner_id uuid not null references auth.users,
  slug text not null unique,
  name text not null,
  club_name text not null default '',
  start_round int not null,
  current_round int not null,
  status text not null default 'active' check (status in ('active', 'finished')),
  draw_rule text not null default 'out' check (draw_rule in ('out', 'survive')),
  all_out_rule text not null default 'rollback' check (all_out_rule in ('rollback', 'split')),
  prize text not null default '',
  suggested_donation_cents int not null default 0,
  fundraising_goal_cents int not null default 0,
  donation_url text,                               -- the club's own donation page
  created_at timestamptz not null default now()
);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues on delete cascade,
  user_id uuid not null references auth.users,
  display_name text not null,
  status text not null default 'alive' check (status in ('alive', 'out', 'winner')),
  eliminated_round int,
  created_at timestamptz not null default now(),
  unique (league_id, user_id)
);

create table public.picks (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries on delete cascade,
  round_id uuid not null references public.rounds,
  team_id uuid not null references public.teams,
  fixture_id uuid not null references public.fixtures,
  result text not null default 'pending'
    check (result in ('pending', 'win', 'draw', 'loss', 'void', 'missed')),
  created_at timestamptz not null default now(),
  unique (entry_id, round_id),
  unique (entry_id, team_id)                       -- never the same team twice
);

-- Donations are pledges recorded when a player says they donated through the
-- club's own page. The platform never holds the money.
create table public.donations (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues on delete cascade,
  entry_id uuid references public.entries on delete set null,
  amount_cents int not null check (amount_cents > 0),
  created_at timestamptz not null default now()
);

create index on public.fixtures (round_id);
create index on public.entries (league_id);
create index on public.picks (round_id);

-- Row level security -------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.competitions enable row level security;
alter table public.teams enable row level security;
alter table public.rounds enable row level security;
alter table public.fixtures enable row level security;
alter table public.leagues enable row level security;
alter table public.entries enable row level security;
alter table public.picks enable row level security;
alter table public.donations enable row level security;

create policy "own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());

create policy "read" on public.competitions for select using (true);
create policy "read" on public.teams for select using (true);
create policy "read" on public.rounds for select using (true);
create policy "read" on public.fixtures for select using (true);
create policy "read" on public.leagues for select using (true);
create policy "read" on public.entries for select using (true);
create policy "read" on public.donations for select using (true);

create policy "create own league" on public.leagues for insert with check (owner_id = auth.uid());
create policy "owner edits league" on public.leagues for update using (owner_id = auth.uid());

create policy "join as yourself" on public.entries for insert with check (user_id = auth.uid());

create policy "record own donation" on public.donations for insert
  with check (entry_id in (select id from public.entries where user_id = auth.uid()));

-- Picks: you always see your own; everyone else's only once the round locks.
create policy "see picks" on public.picks for select using (
  entry_id in (select id from public.entries where user_id = auth.uid())
  or round_id in (select id from public.rounds where deadline <= now())
);
-- Writes go through make_pick() below, which checks every rule.

create or replace function public.make_pick(p_entry uuid, p_team uuid)
returns public.picks
language plpgsql security definer set search_path = public as $$
declare
  v_entry public.entries;
  v_league public.leagues;
  v_round public.rounds;
  v_fixture public.fixtures;
  v_pick public.picks;
begin
  select * into v_entry from entries where id = p_entry and user_id = auth.uid();
  if not found then raise exception 'not_your_entry'; end if;
  if v_entry.status <> 'alive' then raise exception 'entry_not_alive'; end if;

  select * into v_league from leagues where id = v_entry.league_id;
  select * into v_round from rounds
    where competition_id = v_league.competition_id and number = v_league.current_round;
  if not found or v_round.deadline is null or now() >= v_round.deadline then
    raise exception 'round_locked';
  end if;

  select * into v_fixture from fixtures
    where round_id = v_round.id and (home_team_id = p_team or away_team_id = p_team)
      and status not in ('cancelled', 'postponed');
  if not found then raise exception 'team_not_playing'; end if;

  if exists (select 1 from picks where entry_id = p_entry and team_id = p_team and round_id <> v_round.id) then
    raise exception 'team_already_used';
  end if;

  insert into picks (entry_id, round_id, team_id, fixture_id)
  values (p_entry, v_round.id, p_team, v_fixture.id)
  on conflict (entry_id, round_id) do update set team_id = excluded.team_id, fixture_id = excluded.fixture_id
  returning * into v_pick;
  return v_pick;
end $$;

grant execute on function public.make_pick(uuid, uuid) to authenticated;
