import { money } from "@/lib/data";
import { leagueContext } from "@/lib/league-context";
import { CopyButton } from "./CopyButton";

export default async function Invite({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { league } = await leagueContext(slug);
  const link = `${process.env.NEXT_PUBLIC_SITE_URL}/l/${slug}/join`;
  const message =
    `We're running a Last Man Standing${league.club_name ? ` for ${league.club_name}` : ""}! Free to enter` +
    `${league.suggested_donation_cents ? `, ${money(league.suggested_donation_cents)} suggested donation to the club` : ""}. ` +
    `Pick one team a week, last one standing wins${league.prize ? `: ${league.prize}` : ""}. Join here: ${link}`;

  return (
    <div className="card narrow">
      <h2 style={{ fontSize: 26 }}>Invite players</h2>
      <p className="muted small">Share this in your WhatsApp group, team chat or email list. Anyone with the link can join for free.</p>
      <label htmlFor="msg">Message</label>
      <textarea id="msg" readOnly rows={6} value={message} />
      <div className="row" style={{ marginTop: 14 }}>
        <a className="btn wa" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        <CopyButton text={message} />
      </div>
      <label htmlFor="link">Link only</label>
      <input id="link" readOnly value={link} />
    </div>
  );
}
