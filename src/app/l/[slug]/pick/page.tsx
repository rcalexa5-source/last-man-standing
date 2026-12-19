import Link from "next/link";
import { redirect } from "next/navigation";
import { getPicks } from "@/lib/data";
import { leagueContext } from "@/lib/league-context";
import { PickGrid, type Option } from "./PickGrid";

export default async function PickPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { league, round, me, locked, label } = await leagueContext(slug);
  if (!me) redirect(`/l/${slug}/join`);
  const picks = await getPicks([me.id]);
  const used = picks.filter((p) => p.rounds.number !== league.current_round).map((p) => p.team_id);
  const current = picks.find((p) => p.rounds.number === league.current_round)?.team_id ?? null;

  if (me.status !== "alive" || locked || !round) {
    return (
      <div className="card">
        <h2 style={{ fontSize: 26 }}>{label} {league.current_round}</h2>
        <p className="muted">{me.status !== "alive" ? "You're out of this league, so there's nothing to pick." : "Picks are locked for this round. Check back once results are in."}</p>
        <Link className="btn alt" href={`/l/${slug}/standings`}>See standings</Link>
      </div>
    );
  }

  const options: Option[] = round.fixtures
    .filter((f) => f.status !== "cancelled" && f.status !== "postponed")
    .flatMap((f) => [
      { team: f.home, opponent: f.away.name, home: true, kickoff: f.kickoff },
      { team: f.away, opponent: f.home.name, home: false, kickoff: f.kickoff },
    ])
    .map((o) => ({ ...o, used: used.includes(o.team.id) }))
    .sort((a, b) => a.team.name.localeCompare(b.team.name));

  return (
    <div className="card">
      <h2 style={{ fontSize: 26 }}>{label} {league.current_round}: make your pick</h2>
      <p className="muted small" style={{ margin: "4px 0 0" }}>Pick one team to win. A {league.draw_rule === "out" ? "draw or a " : ""}loss and you&apos;re out. Teams you&apos;ve already used are greyed out.</p>
      <PickGrid slug={slug} entryId={me.id} options={options} current={current} />
    </div>
  );
}
