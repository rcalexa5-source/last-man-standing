import Link from "next/link";
import { Crest } from "@/components/Crest";
import { LocalTime } from "@/components/LocalTime";
import { getPicks, money } from "@/lib/data";
import { leagueContext } from "@/lib/league-context";

export default async function LeagueHome({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { league, round, raised, me, locked, label, entries } = await leagueContext(slug);
  const myPicks = me ? await getPicks([me.id]) : [];
  const current = myPicks.find((p) => p.rounds.number === league.current_round);
  const fixture = current && round?.fixtures.find((f) => f.home.id === current.team_id || f.away.id === current.team_id);
  const team = fixture && (fixture.home.id === current!.team_id ? fixture.home : fixture.away);
  const goal = league.fundraising_goal_cents;
  const winners = entries.filter((e) => e.status === "winner");

  const rules = [
    `Pick one team to win each ${label.toLowerCase()}.`,
    "A loss knocks you out.",
    league.competitions.sport === "nfl" ? "A tie counts as a loss." : league.draw_rule === "out" ? "A draw knocks you out." : "A draw keeps you in.",
    "You can't pick the same team twice.",
    league.all_out_rule === "rollback" ? "If everyone left goes out together, they all come back." : "If everyone left goes out together, they share the prize.",
    "Miss a pick and you're out.",
    "If your game is postponed, you survive that round.",
  ];

  return (
    <div className="grid2">
      <div className="stackv">
        <div className="card">
          {league.status === "finished" ? (
            <div className="result win">{winners.map((w) => w.display_name).join(" and ")} {winners.length > 1 ? "share" : "wins"} the prize!</div>
          ) : (
            <>
              <div className="spread">
                <div>
                  <h2 style={{ fontSize: 24 }}>{label} {league.current_round}</h2>
                  <div className="muted small">Picks lock at the first kick-off: <LocalTime iso={round?.deadline ?? null} /></div>
                </div>
                {me?.status === "alive" && !locked && <Link className="btn" href={`/l/${slug}/pick`}>{current ? "Change pick" : "Make your pick"}</Link>}
                {!me && <Link className="btn" href={`/l/${slug}/join`}>Join for free</Link>}
              </div>
              <div style={{ marginTop: 16 }}>
                {me?.status === "out" && <div className="result lose">You were knocked out in {label} {me.eliminated_round}. Keep following to see who wins.</div>}
                {me?.status === "alive" && team && fixture && (
                  <div className="pickbig"><Crest team={team} /><div><b>{team.name}</b> {fixture.home.id === team.id ? "vs" : "at"} {fixture.home.id === team.id ? fixture.away.name : fixture.home.name}<div className="muted small">{locked ? "Locked in" : "You can change this until the deadline"}</div></div></div>
                )}
                {me?.status === "alive" && !current && <p className="muted">{locked ? "You didn't pick in time for this round." : "You haven't picked yet."}</p>}
              </div>
            </>
          )}
        </div>
        <div className="card">
          <h3 style={{ fontSize: 20 }}>Fundraising</h3>
          <p className="muted small" style={{ margin: "6px 0 12px" }}>
            {raised.count} donation{raised.count === 1 ? "" : "s"} so far{league.club_name ? ` for ${league.club_name}` : ""}.
            {league.suggested_donation_cents ? ` Suggested donation ${money(league.suggested_donation_cents)}, and nobody has to pay to play.` : ""}
          </p>
          {goal > 0 && <div className="bar"><i style={{ width: `${Math.min(100, (raised.cents / goal) * 100)}%` }} /></div>}
          <div className="spread" style={{ marginTop: 8 }}><span className="small"><b>{money(raised.cents)}</b> raised</span>{goal > 0 && <span className="small muted">Goal {money(goal)}</span>}</div>
          {league.donation_url && <div className="row" style={{ marginTop: 14 }}><a className="btn alt" href={league.donation_url} target="_blank" rel="noopener noreferrer">Donate to the club</a></div>}
        </div>
      </div>
      <div className="stackv">
        <div className="card">
          <h3 style={{ fontSize: 20 }}>Prize</h3>
          <p style={{ margin: "8px 0 0" }}>{league.prize || "To be announced"}</p>
          <p className="note">Entry is free. Donations go straight to the club and never into the prize.</p>
        </div>
        <div className="card">
          <h3 style={{ fontSize: 20 }}>Rules</h3>
          <ul className="rules small">{rules.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}
