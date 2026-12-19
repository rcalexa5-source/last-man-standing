import type { FixtureStatus } from "@/lib/engine";
import type { ProviderFixture, ProviderTeam, SportsDataProvider } from "./types";

// football-data.org v4. The free tier covers the Premier League and other top
// competitions at 10 requests a minute: https://www.football-data.org/coverage

type FdTeam = { id: number; name: string; shortName?: string; tla?: string };
type FdMatch = {
  id: number; utcDate: string; status: string; matchday: number | null;
  homeTeam: FdTeam; awayTeam: FdTeam;
  score: { fullTime: { home: number | null; away: number | null } };
};

const COLORS: Record<string, string> = {
  ARS: "#db0007", AVL: "#670e36", BOU: "#b50e12", BRE: "#c8102e", BHA: "#0057b8", BUR: "#6c1d45",
  CHE: "#034694", CRY: "#1b458f", EVE: "#003399", FUL: "#333333", LEE: "#1d428a", LIV: "#c8102e",
  MCI: "#6cabdd", MUN: "#da291c", NEW: "#241f20", NOT: "#dd0000", SUN: "#eb172b", TOT: "#132257",
  WHU: "#7a263a", WOL: "#c99a00", IPS: "#3a64a3", LEI: "#003090", SOU: "#d71920",
};

export function colorFor(code: string) {
  if (COLORS[code]) return COLORS[code];
  let h = 0;
  for (const c of code) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 55% 35%)`;
}

export function mapStatus(s: string): FixtureStatus {
  switch (s) {
    case "FINISHED": case "AWARDED": return "final";
    case "IN_PLAY": case "PAUSED": case "SUSPENDED": return "live";
    case "POSTPONED": return "postponed";
    case "CANCELLED": return "cancelled";
    default: return "scheduled"; // SCHEDULED, TIMED
  }
}

const team = (t: FdTeam): ProviderTeam => {
  const code = t.tla ?? t.name.slice(0, 3).toUpperCase();
  return { externalId: `fd:${t.id}`, name: t.shortName ?? t.name, shortName: code, color: colorFor(code) };
};

export function mapMatch(m: FdMatch): ProviderFixture | null {
  if (m.matchday == null) return null;
  return {
    externalId: `fd:${m.id}`,
    round: m.matchday,
    kickoff: m.utcDate,
    status: mapStatus(m.status),
    home: team(m.homeTeam),
    away: team(m.awayTeam),
    homeScore: m.score.fullTime.home,
    awayScore: m.score.fullTime.away,
  };
}

export const footballData: SportsDataProvider = {
  async fixtures(code, season) {
    const res = await fetch(`https://api.football-data.org/v4/competitions/${code}/matches?season=${season}`, {
      headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_API_KEY ?? "" },
      cache: "no-store",
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      const hint = res.status === 400 || res.status === 403 ? " (check FOOTBALL_DATA_API_KEY in Vercel)" : "";
      throw new Error(`football-data.org returned ${res.status}${hint}: ${detail.slice(0, 160)}`);
    }
    const body = (await res.json()) as { matches: FdMatch[] };
    return body.matches.map(mapMatch).filter((m): m is ProviderFixture => m !== null);
  },
};
