/**
 * Pure game logic for Last Man Standing. No database or network access here,
 * so every rule can be unit tested.
 */

export type DrawRule = "out" | "survive";
export type AllOutRule = "rollback" | "split";
export type PickResult = "pending" | "win" | "draw" | "loss" | "void" | "missed";
export type FixtureStatus = "scheduled" | "live" | "final" | "postponed" | "cancelled";

export interface LeagueRules {
  drawRule: DrawRule;
  allOutRule: AllOutRule;
}

export interface Fixture {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  kickoff: Date;
  status: FixtureStatus;
  homeScore: number | null;
  awayScore: number | null;
}

export interface Pick {
  entryId: string;
  teamId: string;
  fixtureId: string;
}

export interface Entry {
  id: string;
  status: "alive" | "out" | "winner";
}

export type PickError =
  | "entry_not_alive"
  | "round_locked"
  | "team_already_used"
  | "team_not_playing"
  | "fixture_started";

/** Picks lock at the first kick-off of the round. */
export function roundDeadline(fixtures: Fixture[]): Date | null {
  const active = fixtures.filter((f) => f.status !== "cancelled" && f.status !== "postponed");
  if (active.length === 0) return null;
  return new Date(Math.min(...active.map((f) => f.kickoff.getTime())));
}

export function validatePick(args: {
  entry: Entry;
  teamId: string;
  usedTeamIds: string[];
  fixtures: Fixture[];
  now: Date;
}): { ok: true; fixture: Fixture } | { ok: false; error: PickError } {
  const { entry, teamId, usedTeamIds, fixtures, now } = args;
  if (entry.status !== "alive") return { ok: false, error: "entry_not_alive" };
  const deadline = roundDeadline(fixtures);
  if (!deadline || now >= deadline) return { ok: false, error: "round_locked" };
  if (usedTeamIds.includes(teamId)) return { ok: false, error: "team_already_used" };
  const fixture = fixtures.find((f) => f.homeTeamId === teamId || f.awayTeamId === teamId);
  if (!fixture || fixture.status === "cancelled") return { ok: false, error: "team_not_playing" };
  if (now >= fixture.kickoff) return { ok: false, error: "fixture_started" };
  return { ok: true, fixture };
}

/** Result of a fixture from one team's point of view, or null if not decided yet. */
export function outcomeFor(fixture: Fixture, teamId: string): PickResult | null {
  if (fixture.status === "postponed" || fixture.status === "cancelled") return "void";
  if (fixture.status !== "final" || fixture.homeScore == null || fixture.awayScore == null) return null;
  const mine = fixture.homeTeamId === teamId ? fixture.homeScore : fixture.awayScore;
  const theirs = fixture.homeTeamId === teamId ? fixture.awayScore : fixture.homeScore;
  if (mine > theirs) return "win";
  if (mine < theirs) return "loss";
  return "draw";
}

/** A round can be settled once every fixture is final, postponed or cancelled. */
export function isRoundComplete(fixtures: Fixture[]): boolean {
  return fixtures.length > 0 && fixtures.every((f) => f.status !== "scheduled" && f.status !== "live");
}

export interface Settlement {
  pickResults: { entryId: string; result: PickResult }[];
  eliminated: string[];
  winners: string[];
  rolledBack: boolean;
}

/**
 * Settle one round for one league.
 * - No pick: out ("missed").
 * - Postponed or cancelled fixture: the pick is void and the player survives.
 * - Draw: depends on the league's draw rule.
 * - If every alive player would go out: "rollback" keeps them all in,
 *   "split" makes them joint winners.
 * - If exactly one player survives, they win.
 */
export function settleRound(args: {
  rules: LeagueRules;
  aliveEntries: Entry[];
  picks: Pick[];
  fixtures: Fixture[];
}): Settlement {
  const { rules, aliveEntries, picks, fixtures } = args;
  if (!isRoundComplete(fixtures)) throw new Error("Round is not complete");
  const byId = new Map(fixtures.map((f) => [f.id, f]));

  const pickResults = aliveEntries.map((e) => {
    const p = picks.find((x) => x.entryId === e.id);
    if (!p) return { entryId: e.id, result: "missed" as PickResult };
    const f = byId.get(p.fixtureId);
    if (!f) throw new Error(`Fixture ${p.fixtureId} not in round`);
    return { entryId: e.id, result: outcomeFor(f, p.teamId) as PickResult };
  });

  const survives = (r: PickResult) =>
    r === "win" || r === "void" || (r === "draw" && rules.drawRule === "survive");

  const survivors = pickResults.filter((r) => survives(r.result)).map((r) => r.entryId);
  const fallers = pickResults.filter((r) => !survives(r.result)).map((r) => r.entryId);

  if (survivors.length === 0 && aliveEntries.length > 0) {
    if (rules.allOutRule === "rollback" && aliveEntries.length > 1) {
      return { pickResults, eliminated: [], winners: [], rolledBack: true };
    }
    return { pickResults, eliminated: [], winners: aliveEntries.map((e) => e.id), rolledBack: false };
  }

  return {
    pickResults,
    eliminated: fallers,
    winners: survivors.length === 1 ? survivors : [],
    rolledBack: false,
  };
}
