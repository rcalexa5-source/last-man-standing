import { describe, expect, it } from "vitest";
import { Fixture, isRoundComplete, outcomeFor, roundDeadline, settleRound, validatePick } from "./index";

const t = (iso: string) => new Date(iso);
const fx = (id: string, h: string, a: string, o: Partial<Fixture> = {}): Fixture => ({
  id, homeTeamId: h, awayTeamId: a, kickoff: t("2027-01-09T15:00:00Z"),
  status: "scheduled", homeScore: null, awayScore: null, ...o,
});
const final = (f: Fixture, hs: number, as: number): Fixture => ({ ...f, status: "final", homeScore: hs, awayScore: as });
const alive = (id: string) => ({ id, status: "alive" as const });

describe("validatePick", () => {
  const fixtures = [fx("f1", "ARS", "CHE", { kickoff: t("2027-01-09T12:30:00Z") }), fx("f2", "LIV", "MUN")];
  const before = t("2027-01-09T10:00:00Z");

  it("accepts an unused team before the deadline", () => {
    const r = validatePick({ entry: alive("e"), teamId: "LIV", usedTeamIds: ["ARS"], fixtures, now: before });
    expect(r).toEqual({ ok: true, fixture: fixtures[1] });
  });
  it("rejects a team already used", () => {
    expect(validatePick({ entry: alive("e"), teamId: "ARS", usedTeamIds: ["ARS"], fixtures, now: before }))
      .toEqual({ ok: false, error: "team_already_used" });
  });
  it("locks at the first kick-off of the round", () => {
    expect(roundDeadline(fixtures)).toEqual(t("2027-01-09T12:30:00Z"));
    expect(validatePick({ entry: alive("e"), teamId: "LIV", usedTeamIds: [], fixtures, now: t("2027-01-09T12:30:00Z") }))
      .toEqual({ ok: false, error: "round_locked" });
  });
  it("rejects knocked-out players and teams not playing", () => {
    expect(validatePick({ entry: { id: "e", status: "out" }, teamId: "LIV", usedTeamIds: [], fixtures, now: before }).ok).toBe(false);
    expect(validatePick({ entry: alive("e"), teamId: "TOT", usedTeamIds: [], fixtures, now: before }))
      .toEqual({ ok: false, error: "team_not_playing" });
  });
  it("ignores postponed fixtures when working out the deadline", () => {
    const f = [fx("a", "ARS", "CHE", { kickoff: t("2027-01-09T08:00:00Z"), status: "postponed" }), fx("b", "LIV", "MUN")];
    expect(roundDeadline(f)).toEqual(t("2027-01-09T15:00:00Z"));
  });
});

describe("outcomeFor", () => {
  it("works out win, loss, draw, void and pending", () => {
    const f = final(fx("f", "ARS", "CHE"), 2, 1);
    expect(outcomeFor(f, "ARS")).toBe("win");
    expect(outcomeFor(f, "CHE")).toBe("loss");
    expect(outcomeFor(final(fx("f", "ARS", "CHE"), 0, 0), "CHE")).toBe("draw");
    expect(outcomeFor(fx("f", "ARS", "CHE", { status: "postponed" }), "ARS")).toBe("void");
    expect(outcomeFor(fx("f", "ARS", "CHE"), "ARS")).toBeNull();
  });
});

describe("settleRound", () => {
  const f1 = final(fx("f1", "ARS", "CHE"), 2, 0);
  const f2 = final(fx("f2", "LIV", "MUN"), 1, 1);
  const f3 = fx("f3", "TOT", "WHU", { status: "postponed" });
  const fixtures = [f1, f2, f3];
  const rules = { drawRule: "out" as const, allOutRule: "rollback" as const };

  it("refuses to settle an unfinished round", () => {
    expect(isRoundComplete([f1, fx("x", "A", "B")])).toBe(false);
    expect(() => settleRound({ rules, aliveEntries: [], picks: [], fixtures: [fx("x", "A", "B")] })).toThrow();
  });

  it("knocks out losers, draws and missed picks; voids postponed games", () => {
    const s = settleRound({
      rules,
      aliveEntries: ["a", "b", "c", "d", "e"].map(alive),
      picks: [
        { entryId: "a", teamId: "ARS", fixtureId: "f1" },
        { entryId: "b", teamId: "CHE", fixtureId: "f1" },
        { entryId: "c", teamId: "LIV", fixtureId: "f2" },
        { entryId: "d", teamId: "TOT", fixtureId: "f3" },
      ],
      fixtures,
    });
    expect(s.pickResults).toEqual([
      { entryId: "a", result: "win" }, { entryId: "b", result: "loss" }, { entryId: "c", result: "draw" },
      { entryId: "d", result: "void" }, { entryId: "e", result: "missed" },
    ]);
    expect(s.eliminated).toEqual(["b", "c", "e"]);
    expect(s.winners).toEqual([]);
  });

  it("keeps draws alive when the league says so", () => {
    const s = settleRound({ rules: { ...rules, drawRule: "survive" }, aliveEntries: [alive("c")],
      picks: [{ entryId: "c", teamId: "MUN", fixtureId: "f2" }], fixtures });
    expect(s.eliminated).toEqual([]);
  });

  it("crowns the last player standing", () => {
    const s = settleRound({ rules, aliveEntries: [alive("a"), alive("b")],
      picks: [{ entryId: "a", teamId: "ARS", fixtureId: "f1" }, { entryId: "b", teamId: "CHE", fixtureId: "f1" }], fixtures });
    expect(s.winners).toEqual(["a"]);
    expect(s.eliminated).toEqual(["b"]);
  });

  it("rolls everyone back when all go out together", () => {
    const s = settleRound({ rules, aliveEntries: [alive("a"), alive("b")],
      picks: [{ entryId: "a", teamId: "CHE", fixtureId: "f1" }, { entryId: "b", teamId: "LIV", fixtureId: "f2" }], fixtures });
    expect(s).toMatchObject({ rolledBack: true, eliminated: [], winners: [] });
  });

  it("splits the prize when all go out together and the league says split", () => {
    const s = settleRound({ rules: { ...rules, allOutRule: "split" }, aliveEntries: [alive("a"), alive("b")],
      picks: [{ entryId: "a", teamId: "CHE", fixtureId: "f1" }, { entryId: "b", teamId: "LIV", fixtureId: "f2" }], fixtures });
    expect(s.winners).toEqual(["a", "b"]);
  });
});
