-- Since mid-2026, new Supabase projects don't expose new tables to the Data API
-- (supabase-js) until you grant access explicitly:
-- https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically
-- Row level security policies in 0001 still decide which rows each user sees.

grant usage on schema public to anon, authenticated, service_role;

grant select on public.competitions, public.teams, public.rounds, public.fixtures,
  public.leagues, public.entries, public.picks, public.donations to anon, authenticated;

grant insert, update on public.leagues to authenticated;
grant insert on public.entries, public.donations to authenticated;
grant select, insert, update on public.profiles to authenticated;

grant all on all tables in schema public to service_role;
