import type { FixtureStatus } from "@/lib/engine";

/** What every sports data provider must return, whatever the sport. */
export interface ProviderTeam { externalId: string; name: string; shortName: string; color: string }
export interface ProviderFixture {
  externalId: string;
  round: number;
  kickoff: string; // ISO, UTC
  status: FixtureStatus;
  home: ProviderTeam;
  away: ProviderTeam;
  homeScore: number | null;
  awayScore: number | null;
}
export interface SportsDataProvider {
  fixtures(competitionCode: string, season: string): Promise<ProviderFixture[]>;
}
