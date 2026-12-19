# Last Man Standing

A free-to-play Last Man Standing (survivor pool) platform for club fundraisers and group chats.
Players pick one team to win each round, can never reuse a team, and are knocked out by a loss
(or a draw, if the league says so). The last player left wins a sponsor-donated prize. Clubs
collect optional donations on their own donation page, so the platform never holds money.

## Stack

- Next.js 15 (App Router, TypeScript), deployed on Vercel
- Supabase: Postgres, email magic-link sign-in, row level security
- football-data.org for Premier League fixtures and results (free tier)

## What's in it

| Area | Where |
| --- | --- |
| Game rules (picks, results, knockouts, rollback, winners) | `src/lib/engine` (pure, unit tested) |
| Database schema, security rules, `make_pick` function | `supabase/migrations/0001_init.sql` |
| Fixtures and results sync | `src/lib/sync.ts`, `src/lib/providers` |
| Round settling | `src/lib/settle.ts` |
| Scheduled job | `src/app/api/cron/route.ts`, `vercel.json` |
| Screens | `src/app` (home, sign in, create league, league, pick, standings, invite, join) |

## Set up

1. **Supabase.** Create a project at [supabase.com](https://supabase.com). In the SQL editor, run
   `supabase/migrations/0001_init.sql`, then `supabase/migrations/0002_grants.sql`, then `supabase/seed.sql`.
   Under Authentication > URL configuration, set the Site URL to your app's URL and add
   `https://YOUR-APP/auth/callback` as a redirect URL.
2. **football-data.org.** Register for a free API key at
   [football-data.org](https://www.football-data.org/client/register).
3. **Environment.** Copy `.env.example` to `.env.local` and fill it in.
4. **Run it.**
   ```bash
   npm install
   npm run dev
   ```
5. **Load fixtures.** Call the job once to pull the season's fixtures:
   ```bash
   curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron
   ```
6. **Deploy.** Import the repo into [Vercel](https://vercel.com), add the same environment variables,
   and the job runs daily at 07:00 UTC from `vercel.json`. Vercel's free plan allows one run a day;
   for faster results after games, upgrade or call `/api/cron` from another scheduler.

## Checks

```bash
npm test          # game engine and data mapping
npm run typecheck
npm run lint
npm run build
```

## Rules the engine applies

- Picks lock at the first kick-off of the round, and can be changed until then.
- No pick by the deadline: out.
- Postponed or cancelled game: the pick is void and the player survives.
- Draw: out or survive, set per league.
- Everyone left goes out in the same round: they all come back, or share the prize, set per league.
- One player left: they win. Season ends with several left: they share the prize.

## Not built yet

- NFL fixtures (needs a data provider; the `SportsDataProvider` interface is ready)
- Pick reminders by WhatsApp, SMS or email
- Organiser tools: edit a league, remove a player, override a result
- Verified donations (today a donation is recorded when the player says they gave)
- Paid entry of any kind, which needs legal review first
