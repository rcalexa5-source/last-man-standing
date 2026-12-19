import { describe, expect, it } from "vitest";
import { mapMatch, mapStatus } from "./football-data";

describe("football-data mapping", () => {
  it("maps statuses", () => {
    expect(mapStatus("TIMED")).toBe("scheduled");
    expect(mapStatus("IN_PLAY")).toBe("live");
    expect(mapStatus("FINISHED")).toBe("final");
    expect(mapStatus("POSTPONED")).toBe("postponed");
  });
  it("maps a finished match", () => {
    const f = mapMatch({
      id: 1, utcDate: "2027-01-09T15:00:00Z", status: "FINISHED", matchday: 21,
      homeTeam: { id: 57, name: "Arsenal FC", shortName: "Arsenal", tla: "ARS" },
      awayTeam: { id: 61, name: "Chelsea FC", shortName: "Chelsea", tla: "CHE" },
      score: { fullTime: { home: 2, away: 1 } },
    });
    expect(f).toMatchObject({ externalId: "fd:1", round: 21, status: "final", homeScore: 2, awayScore: 1,
      home: { externalId: "fd:57", name: "Arsenal", shortName: "ARS", color: "#db0007" } });
  });
});
