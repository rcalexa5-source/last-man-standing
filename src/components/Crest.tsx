import type { Team } from "@/lib/data";

export function Crest({ team, size }: { team: Pick<Team, "short_name" | "color">; size?: number }) {
  const style = { background: team.color, ...(size ? { width: size, height: size } : {}) };
  return <span className="crest" style={style}>{team.short_name}</span>;
}
