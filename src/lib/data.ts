import type { Fixture as EngineFixture } from "@/lib/engine";
import { supabaseServer } from "@/lib/supabase/server";

export type Team = { id: string; name: string; short_name: string; color: string };
export type Competition = { id: string; sport: string; name: string; season: string; round_label: string };
export type League = {
  id: string; slug: string; name: string; club_name: string; owner_id: string; competition_id: string;
  start_round: number; current_round: number; status: "active" | "finished";
  draw_rule: "out" | "survive"; all_out_rule: "rollback" | "split"; prize: string;
  suggested_donation_cents: number; fundraising_goal_cents: number; donation_url: string | null;
  competitions: Competition;
};
export type FixtureRow = {
  id: string; kickoff: string; status: EngineFixture["status"]; home_score: number | null; away_score: number | null;
  home: Team; away: Team;
};
export type Entry = { id: string; user_id: string; display_name: string; status: "alive" | "out" | "winner"; eliminated_round: number | null };
export type PickRow = { entry_id: string; team_id: string; result: string; rounds: { number: number } };

export async function getLeague(slug: string) {
  const sb = await supabaseServer();
  const { data } = await sb.from("leagues").select("*, competitions(*)").eq("slug", slug).maybeSingle();
  return data as League | null;
}

export async function getRound(competitionId: string, number: number) {
  const sb = await supabaseServer();
  const { data } = await sb
    .from("rounds")
    .select("id, number, deadline, settled_at, fixtures(id, kickoff, status, home_score, away_score, home:home_team_id(id,name,short_name,color), away:away_team_id(id,name,short_name,color))")
    .eq("competition_id", competitionId)
    .eq("number", number)
    .maybeSingle();
  if (!data) return null;
  const fixtures = ((data.fixtures ?? []) as unknown as FixtureRow[]).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  return { id: data.id as string, number: data.number as number, deadline: data.deadline as string | null, fixtures };
}

export async function getEntries(leagueId: string) {
  const sb = await supabaseServer();
  const { data } = await sb.from("entries").select("id, user_id, display_name, status, eliminated_round").eq("league_id", leagueId).order("created_at");
  return (data ?? []) as Entry[];
}

/** Picks visible to the current user: their own, plus everyone's from locked rounds. */
export async function getPicks(entryIds: string[]) {
  if (entryIds.length === 0) return [];
  const sb = await supabaseServer();
  const { data } = await sb.from("picks").select("entry_id, team_id, result, rounds(number)").in("entry_id", entryIds);
  return ((data ?? []) as unknown as PickRow[]).sort((a, b) => a.rounds.number - b.rounds.number);
}

export async function getTeams(sport: string) {
  const sb = await supabaseServer();
  const { data } = await sb.from("teams").select("id, name, short_name, color").eq("sport", sport);
  return (data ?? []) as Team[];
}

export async function getRaised(leagueId: string) {
  const sb = await supabaseServer();
  const { data } = await sb.from("donations").select("amount_cents").eq("league_id", leagueId);
  const rows = data ?? [];
  return { cents: rows.reduce((s, r) => s + r.amount_cents, 0), count: rows.length };
}

export const money = (cents: number) =>
  "$" + (cents / 100).toLocaleString("en-US", { maximumFractionDigits: cents % 100 ? 2 : 0 });

export const formatDeadline = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-US", { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" })
    : "To be confirmed";
