-- Premier League 2026/27, synced from football-data.org (competition code PL).
insert into public.competitions (sport, name, season, round_label, provider, provider_code)
values ('soccer', 'Premier League', '2026', 'Gameweek', 'football-data', 'PL')
on conflict do nothing;
