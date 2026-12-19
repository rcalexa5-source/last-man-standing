import type { SupabaseClient } from "@supabase/supabase-js";
import { PROVIDERS } from "@/lib/providers";
import type { ProviderTeam } from "@/lib/providers/types";

/** Pull fixtures and results for every active competition into the database. */
export async function syncCompetitions(sb: SupabaseClient) {
  const { data: comps, error } = await sb.from("competitions").select("*").eq("active", true);
  if (error) throw new Error(`Reading competitions: ${error.message}`);
  const report: Record<string, number> = {};

  for (const c of comps ?? []) {
    const provider = PROVIDERS[c.provider];
    if (!provider || !c.provider_code) continue;
    const fixtures = await provider.fixtures(c.provider_code, c.season);

    // Teams
    const teams = new Map<string, ProviderTeam>();
    fixtures.forEach((f) => { teams.set(f.home.externalId, f.home); teams.set(f.away.externalId, f.away); });
    const { data: teamRows, error: te } = await sb.from("teams").upsert(
      [...teams.values()].map((t) => ({ sport: c.sport, external_id: t.externalId, name: t.name, short_name: t.shortName, color: t.color })),
      { onConflict: "sport,external_id" },
    ).select("id, external_id");
    if (te) throw new Error(`Saving teams: ${te.message}`);
    const teamId = new Map((teamRows ?? []).map((t) => [t.external_id as string, t.id as string]));

    // Rounds, with the deadline at the first kick-off that is still going ahead
    const numbers = [...new Set(fixtures.map((f) => f.round))];
    const rounds = numbers.map((n) => {
      const ks = fixtures.filter((f) => f.round === n && f.status !== "postponed" && f.status !== "cancelled").map((f) => f.kickoff).sort();
      return { competition_id: c.id, number: n, deadline: ks[0] ?? null };
    });
    const { data: roundRows, error: re } = await sb.from("rounds").upsert(rounds, { onConflict: "competition_id,number" }).select("id, number");
    if (re) throw new Error(`Saving rounds: ${re.message}`);
    const roundId = new Map((roundRows ?? []).map((r) => [r.number as number, r.id as string]));

    // Fixtures
    const { error: fe } = await sb.from("fixtures").upsert(
      fixtures.map((f) => ({
        external_id: f.externalId, round_id: roundId.get(f.round), kickoff: f.kickoff, status: f.status,
        home_team_id: teamId.get(f.home.externalId), away_team_id: teamId.get(f.away.externalId),
        home_score: f.homeScore, away_score: f.awayScore,
      })),
      { onConflict: "external_id" },
    );
    if (fe) throw new Error(`Saving fixtures: ${fe.message}`);
    report[`${c.name} ${c.season}`] = fixtures.length;
  }
  return report;
}
