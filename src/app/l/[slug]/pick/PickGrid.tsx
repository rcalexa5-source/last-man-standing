"use client";
import { useState, useTransition } from "react";
import { Crest } from "@/components/Crest";
import type { Team } from "@/lib/data";
import { makePick } from "./actions";

export type Option = { team: Team; opponent: string; home: boolean; kickoff: string; used: boolean };

export function PickGrid({ slug, entryId, options, current }: { slug: string; entryId: string; options: Option[]; current: string | null }) {
  const [selected, setSelected] = useState<string | null>(current);
  const [saved, setSaved] = useState<string | null>(current);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      if (!selected) return;
      const res = await makePick(slug, entryId, selected);
      if (res.ok) { setSaved(selected); setMessage("Pick saved. You can change it until the deadline."); }
      else setMessage(res.error);
    });

  return (
    <>
      <div className="teams">
        {options.map((o) => (
          <button key={o.team.id} type="button" className="team" disabled={o.used} aria-pressed={selected === o.team.id} onClick={() => setSelected(o.team.id)}>
            <Crest team={o.team} />
            <span><b>{o.team.name}</b><small>{o.home ? "vs" : "at"} {o.opponent}{o.used ? " · used" : ""}</small></span>
          </button>
        ))}
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn" onClick={save} disabled={!selected || selected === saved || pending}>
          {pending ? "Saving…" : selected && selected === saved ? "Pick saved" : "Lock in pick"}
        </button>
        {message && <span role="status" className="small">{message}</span>}
      </div>
    </>
  );
}
