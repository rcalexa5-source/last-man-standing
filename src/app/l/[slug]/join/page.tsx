import Link from "next/link";
import { money } from "@/lib/data";
import { leagueContext } from "@/lib/league-context";
import { joinLeague } from "./actions";

export default async function Join({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ error?: string }> }) {
  const { slug } = await params;
  const { error } = await searchParams;
  const { league, user, me, locked, label } = await leagueContext(slug);
  const suggested = league.suggested_donation_cents / 100;
  const amounts = [...new Set([0, 5, 10, suggested, 20].filter((a) => a >= 0))].sort((a, b) => a - b);

  if (me) {
    return (
      <div className="card narrow">
        <h2 style={{ fontSize: 26 }}>You&apos;re in, {me.display_name}!</h2>
        <p>Your pick for {label.toLowerCase()} {league.current_round} is due before the first kick-off.</p>
        <div className="row">
          <Link className="btn" href={`/l/${slug}/pick`}>Make your pick</Link>
          {league.donation_url && <a className="btn alt" href={league.donation_url} target="_blank" rel="noopener noreferrer">Donate to the club</a>}
        </div>
      </div>
    );
  }

  const lateEntry = league.current_round > league.start_round || locked;
  return (
    <div className="card narrow">
      <p className="muted small" style={{ margin: 0 }}>You&apos;ve been invited to</p>
      <h2 style={{ fontSize: 32, marginTop: 4 }}>{league.name}</h2>
      <p>Free to play{league.club_name ? `, supporting ${league.club_name}` : ""}.</p>
      <ul className="rules small">
        <li>Pick one team to win each {label.toLowerCase()}.</li>
        <li>Win and you&apos;re through. Lose{league.draw_rule === "out" ? " or draw" : ""} and you&apos;re out.</li>
        <li>You can&apos;t pick the same team twice.</li>
        {league.prize && <li>Last one standing wins: {league.prize}.</li>}
      </ul>
      {lateEntry ? (
        <p className="result lose">Entries for this league have closed. Ask the organiser about the next one.</p>
      ) : !user ? (
        <div className="row" style={{ marginTop: 16 }}><Link className="btn" href={`/login?next=/l/${slug}/join`}>Sign in to join</Link></div>
      ) : (
        <form action={joinLeague}>
          <input type="hidden" name="slug" value={slug} />
          <label htmlFor="display_name">Your name</label>
          <input id="display_name" name="display_name" required maxLength={30} autoComplete="name" />
          {(league.donation_url || suggested > 0) && (
            <>
              <label>Donating to the club? (optional)</label>
              <div className="chips">
                {amounts.map((a) => (
                  <label key={a}><input type="radio" name="donation" value={a} defaultChecked={a === 0} /><span>{a ? money(a * 100) : "Not now"}</span></label>
                ))}
              </div>
              <p className="note">You don&apos;t need to donate to play. {league.donation_url ? "We'll take you to the club's donation page after you join." : ""} Donations go to the club, not the prize.</p>
            </>
          )}
          {error && <p className="error">{error}</p>}
          <div className="row" style={{ marginTop: 16 }}><button className="btn">Join the league</button></div>
        </form>
      )}
    </div>
  );
}
