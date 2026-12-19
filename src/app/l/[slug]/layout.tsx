import { sportOf } from "@/components/Field";
import { NavTabs } from "@/components/NavTabs";
import { SiteHeader } from "@/components/SiteHeader";
import { money } from "@/lib/data";
import { leagueContext } from "@/lib/league-context";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { league } = await leagueContext((await params).slug);
  return {
    title: league.name,
    description: `Free to play${league.club_name ? `, raising money for ${league.club_name}` : ""}. Pick one team a week, last one standing wins.`,
  };
}

export default async function LeagueLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { league, entries, raised, me, label } = await leagueContext(slug);
  const alive = entries.filter((e) => e.status !== "out").length;
  const sport = sportOf(league.competitions.sport);
  return (
    <div className="sport" data-sport={sport}>
      <SiteHeader sport={sport}>
        <NavTabs base={`/l/${slug}`} joined={!!me} />
        <div className="hero">
          <div>
            <h1>{league.name}</h1>
            <p>{league.club_name ? `Supporting ${league.club_name}. ` : ""}{league.competitions.name}, {entries.length} player{entries.length === 1 ? "" : "s"}.</p>
          </div>
          <div className="kpis" role="group" aria-label="Scoreboard">
            <div className="kpi hi"><b>{alive}</b><span>still standing</span></div>
            <div className="kpi"><b>{league.current_round}</b><span>{label.toLowerCase()}</span></div>
            <div className="kpi"><b>{money(raised.cents)}</b><span>raised for the club</span></div>
          </div>
        </div>
      </SiteHeader>
      <main className="wrap">{children}</main>
    </div>
  );
}
