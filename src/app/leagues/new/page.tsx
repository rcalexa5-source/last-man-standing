import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { syncCompetitions } from "@/lib/sync";
import { createLeague } from "./actions";

export default async function NewLeague({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/leagues/new");
  const { error } = await searchParams;
  const sb = await supabaseServer();
  const { data: comps, error: compsError } = await sb.from("competitions").select("id, name, season, round_label").eq("active", true);
  const upcoming = () =>
    sb.from("rounds").select("competition_id, number, deadline")
      .gt("deadline", new Date().toISOString()).order("number").limit(200);
  let { data: rounds } = await upcoming();

  // First visit after setup: no fixtures yet, so load them now rather than
  // waiting for the daily job.
  let loadError: string | null = null;
  if ((comps ?? []).length && !(rounds ?? []).length) {
    try {
      await syncCompetitions(supabaseAdmin());
      ({ data: rounds } = await upcoming());
    } catch (e) {
      loadError = e instanceof Error ? e.message : String(e);
      console.error("Fixture sync failed", e);
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="wrap">
        <form className="card narrow" action={createLeague}>
          <h1 style={{ fontSize: 30 }}>Create a league</h1>
          <p className="muted small">Takes a minute. You&apos;ll get a link to share in your WhatsApp group.</p>
          {error && <p className="error">{error}</p>}
          {compsError && <p className="error">Couldn&apos;t read competitions: {compsError.message}. If it says permission denied, run supabase/migrations/0002_grants.sql in the Supabase SQL editor.</p>}
          {!compsError && !(comps ?? []).length && <p className="error">No competitions are set up yet. Run supabase/seed.sql in the Supabase SQL editor.</p>}
          {loadError && <p className="error">Couldn&apos;t load fixtures: {loadError}</p>}
          {!loadError && (comps ?? []).length > 0 && !(rounds ?? []).length && <p className="error">No upcoming rounds were found for this season.</p>}
          <label htmlFor="name">League name</label>
          <input id="name" name="name" required maxLength={40} placeholder="U12 Lions Last Man Standing" />
          <label htmlFor="club_name">Club or cause it supports</label>
          <input id="club_name" name="club_name" maxLength={60} placeholder="Lions Youth Soccer Club" />
          <label htmlFor="display_name">Your name, as players will see it</label>
          <input id="display_name" name="display_name" required maxLength={30} />
          <label htmlFor="start">Competition and first round</label>
          <select id="start" name="start" required>
            {(comps ?? []).map((c) => (
              <optgroup key={c.id} label={`${c.name} ${c.season}`}>
                {(rounds ?? []).filter((r) => r.competition_id === c.id).slice(0, 8).map((r) => (
                  <option key={r.number} value={`${c.id}:${r.number}`}>{c.round_label} {r.number}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <label htmlFor="prize">Prize for the winner</label>
          <input id="prize" name="prize" maxLength={80} placeholder="Two match tickets, donated by a local sponsor" />
          <label htmlFor="donation">Suggested donation ($)</label>
          <input id="donation" name="donation" type="number" min={0} step={1} defaultValue={10} inputMode="numeric" />
          <label htmlFor="goal">Fundraising goal ($)</label>
          <input id="goal" name="goal" type="number" min={0} step={50} defaultValue={1000} inputMode="numeric" />
          <label htmlFor="donation_url">Your club&apos;s donation page (optional)</label>
          <input id="donation_url" name="donation_url" type="url" placeholder="https://" />
          <label htmlFor="draw_rule">If your team draws</label>
          <select id="draw_rule" name="draw_rule"><option value="out">You&apos;re out</option><option value="survive">You survive</option></select>
          <label htmlFor="all_out_rule">If everyone is knocked out in the same round</label>
          <select id="all_out_rule" name="all_out_rule"><option value="rollback">They all come back</option><option value="split">They share the prize</option></select>
          <p className="note">Entry is always free. Donations go to your club, not into the prize.</p>
          <div className="row" style={{ marginTop: 16 }}><button className="btn">Create league</button></div>
        </form>
      </main>
    </>
  );
}
