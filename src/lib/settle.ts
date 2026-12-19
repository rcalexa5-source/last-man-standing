import type { SupabaseClient } from "@supabase/supabase-js";
import { Fixture, isRoundComplete, settleRound } from "@/lib/engine";

type Row = Record<string, unknown>;

/** Settle the current round of every active league whose round has finished. */
export async function settleLeagues(sb: SupabaseClient) {
  const { data: leagues, error } = await sb.from("leagues").select("*").eq("status", "active");
  if (error) throw error;
  const settled: string[] = [];

  for (const league of leagues ?? []) {
    const { data: round } = await sb.from("rounds").select("id, number, fixtures(*)")
      .eq("competition_id", league.competition_id).eq("number", league.current_round).maybeSingle();
    if (!round) continue;
    const fixtures: Fixture[] = (round.fixtures as Row[]).map((f) => ({
      id: f.id as string, homeTeamId: f.home_team_id as string, awayTeamId: f.away_team_id as string,
      kickoff: new Date(f.kickoff as string), status: f.status as Fixture["status"],
      homeScore: f.home_score as number | null, awayScore: f.away_score as number | null,
    }));
    if (!isRoundComplete(fixtures)) continue;

    const { data: entries } = await sb.from("entries").select("id, status").eq("league_id", league.id).eq("status", "alive");
    const alive = (entries ?? []) as { id: string; status: "alive" }[];
    const { data: picks } = await sb.from("picks").select("id, entry_id, team_id, fixture_id").eq("round_id", round.id)
      .in("entry_id", alive.map((e) => e.id));

    const result = settleRound({
      rules: { drawRule: league.draw_rule, allOutRule: league.all_out_rule },
      aliveEntries: alive,
      picks: (picks ?? []).map((p) => ({ entryId: p.entry_id, teamId: p.team_id, fixtureId: p.fixture_id })),
      fixtures,
    });

    for (const r of result.pickResults) {
      const p = (picks ?? []).find((x) => x.entry_id === r.entryId);
      if (p) await sb.from("picks").update({ result: r.result }).eq("id", p.id);
    }
    if (result.eliminated.length)
      await sb.from("entries").update({ status: "out", eliminated_round: round.number }).in("id", result.eliminated);

    // Does the competition have another round to play?
    const { data: next } = await sb.from("rounds").select("id")
      .eq("competition_id", league.competition_id).eq("number", league.current_round + 1).maybeSingle();
    const survivors = alive.filter((e) => !result.eliminated.includes(e.id)).map((e) => e.id);
    const winners = result.winners.length ? result.winners : !next ? survivors : [];

    if (winners.length) {
      await sb.from("entries").update({ status: "winner" }).in("id", winners);
      await sb.from("leagues").update({ status: "finished" }).eq("id", league.id);
    } else {
      await sb.from("leagues").update({ current_round: league.current_round + 1 }).eq("id", league.id);
    }
    settled.push(`${league.slug}: round ${round.number}, ${result.eliminated.length} out${result.rolledBack ? " (rolled back)" : ""}${winners.length ? ", finished" : ""}`);
  }
  return settled;
}
