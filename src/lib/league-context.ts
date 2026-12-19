import { cache } from "react";
import { notFound } from "next/navigation";
import { getEntries, getLeague, getRaised, getRound } from "@/lib/data";
import { currentUser } from "@/lib/supabase/server";

/** Everything a league page needs. Cached per request so layout and page share it. */
export const leagueContext = cache(async (slug: string) => {
  const league = await getLeague(slug);
  if (!league) notFound();
  const [user, round, entries, raised] = await Promise.all([
    currentUser(),
    getRound(league.competition_id, league.current_round),
    getEntries(league.id),
    getRaised(league.id),
  ]);
  const me = user ? entries.find((e) => e.user_id === user.id) ?? null : null;
  const locked = !round?.deadline || new Date(round.deadline) <= new Date();
  return { league, round, entries, raised, user, me, locked, label: league.competitions.round_label };
});
