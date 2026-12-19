import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { currentUser, supabaseServer } from "@/lib/supabase/server";

export default async function Home() {
  const user = await currentUser();
  let mine: { status: string; leagues: { slug: string; name: string; club_name: string } }[] = [];
  if (user) {
    const sb = await supabaseServer();
    const { data } = await sb.from("entries").select("status, leagues(slug, name, club_name)").eq("user_id", user.id);
    mine = (data ?? []) as unknown as typeof mine;
  }
  return (
    <>
      <SiteHeader>
        <div className="hero">
          <div>
            <h1>Pick one team a week. Last one standing wins.</h1>
            <p>Run a free Last Man Standing for your club, school or group chat. We handle picks, results and knockouts, and your club collects donations along the way.</p>
            <div className="row" style={{ marginTop: 18 }}>
              <Link className="btn lime" href="/leagues/new">Create a league</Link>
            </div>
          </div>
        </div>
      </SiteHeader>
      <main className="wrap">
        {user ? (
          <div className="card">
            <h2 style={{ fontSize: 24 }}>Your leagues</h2>
            {mine.length === 0 ? (
              <p className="muted">You haven&apos;t joined a league yet. Create one, or open an invite link from your group chat.</p>
            ) : (
              <table><tbody>
                {mine.map((e) => (
                  <tr key={e.leagues.slug}>
                    <td><Link href={`/l/${e.leagues.slug}`}><b>{e.leagues.name}</b></Link><div className="muted small">{e.leagues.club_name}</div></td>
                    <td><span className={`pill ${e.status}`}>{e.status === "alive" ? "Still in" : e.status === "winner" ? "Winner" : "Out"}</span></td>
                  </tr>
                ))}
              </tbody></table>
            )}
          </div>
        ) : (
          <div className="grid2">
            <div className="card"><h3>How it works</h3><ul className="rules">
              <li>Pick one team to win each round.</li><li>Win and you&apos;re through. Lose or draw and you&apos;re out.</li>
              <li>You can&apos;t pick the same team twice.</li><li>The last player left wins the prize.</li></ul></div>
            <div className="card"><h3>For clubs</h3><p className="muted">Entry is free, with a suggested donation that goes straight to your club. Prizes come from sponsors, never from players&apos; money.</p></div>
          </div>
        )}
      </main>
    </>
  );
}
