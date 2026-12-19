import { getPicks, getTeams } from "@/lib/data";
import { leagueContext } from "@/lib/league-context";

const ORDER = { winner: 0, alive: 1, out: 2 } as const;

export default async function Standings({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { league, entries, me, label } = await leagueContext(slug);
  const [picks, teams] = await Promise.all([getPicks(entries.map((e) => e.id)), getTeams(league.competitions.sport)]);
  const short = new Map(teams.map((t) => [t.id, t.short_name]));
  const rows = [...entries].sort(
    (a, b) => ORDER[a.status] - ORDER[b.status] || (b.eliminated_round ?? 999) - (a.eliminated_round ?? 999) || a.display_name.localeCompare(b.display_name),
  );
  const standing = entries.filter((e) => e.status !== "out").length;

  return (
    <div className="card">
      <div className="spread"><h2 style={{ fontSize: 26 }}>Standings</h2><span className="muted small">{standing} of {entries.length} still standing</span></div>
      <div className="scroll" style={{ marginTop: 10 }}>
        <table>
          <thead><tr><th className="pos" aria-label="Position">#</th><th>Player</th><th>Status</th><th>Picks so far</th></tr></thead>
          <tbody>
            {rows.map((e, i) => (
              <tr key={e.id} className={e.status}>
                <td className="pos">{i + 1}</td>
                <td><b>{e.display_name}</b>{me?.id === e.id && <span className="muted small"> (you)</span>}</td>
                <td><span className={`pill ${e.status}`}>{e.status === "alive" ? "In" : e.status === "winner" ? "Winner" : `Out, ${label.toLowerCase()} ${e.eliminated_round}`}</span></td>
                <td><div className="hist">
                  {picks.filter((p) => p.entry_id === e.id).map((p) => (
                    <span key={p.rounds.number} className={p.result === "loss" || p.result === "draw" && league.draw_rule === "out" ? "lost" : ""} title={`${label} ${p.rounds.number}`}>
                      {short.get(p.team_id) ?? "?"}
                    </span>
                  ))}
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">Everyone&apos;s picks for {label.toLowerCase()} {league.current_round} show once it locks at the first kick-off.</p>
    </div>
  );
}
