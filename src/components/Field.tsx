/** Sport-specific artwork: the logo mark and the field markings behind the header. */

export type Sport = "soccer" | "nfl";

export function sportOf(value: string | null | undefined): Sport {
  return value === "nfl" ? "nfl" : "soccer";
}

export function Logo({ sport = "soccer" }: { sport?: Sport }) {
  if (sport === "nfl") {
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill="#fff" />
        <g transform="rotate(-35 20 20)">
          <ellipse cx="20" cy="20" rx="13" ry="8" fill="#7a3f1d" />
          <path d="M9.5 15.5c1.5 1 1.5 8 0 9M30.5 15.5c-1.5 1-1.5 8 0 9" stroke="#fff" strokeWidth="1.4" fill="none" />
          <path d="M15 20h10M17 18v4M19.5 18v4M22 18v4M24.5 18v4" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#fff" stroke="#12201a" strokeWidth="1.2" />
      <path d="M20 13.5l6.2 4.5-2.4 7.3h-7.6l-2.4-7.3z" fill="#12201a" />
      <path d="M20 13.5V5.3M26.2 18l7.4-2.6M23.8 25.3l4.6 6.6M16.2 25.3l-4.6 6.6M13.8 18l-7.4-2.6" stroke="#12201a" strokeWidth="1.4" />
      <path d="M15.5 3.1l4.5 2.2 4.5-2.2M35.4 12.2l-1.8 3.2.7 4.6M31.5 33.6l-3.1-1.7-4.9 1.5M8.5 33.6l3.1-1.7 4.9 1.5M4.6 12.2l1.8 3.2-.7 4.6" stroke="#12201a" strokeWidth="1.4" fill="none" />
    </svg>
  );
}

/** Pitch or gridiron lines, drawn faintly behind the header content. */
export function FieldLines({ sport = "soccer" }: { sport?: Sport }) {
  return (
    <svg className="field" viewBox={sport === "nfl" ? "0 0 1200 260" : "0 0 1200 400"} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {sport === "nfl" ? <Gridiron /> : <Pitch />}
    </svg>
  );
}

function Pitch() {
  return (
    <g fill="none" stroke="#fff" strokeWidth="3">
      <rect x="30" y="20" width="1140" height="360" />
      <line x1="600" y1="20" x2="600" y2="380" />
      <circle cx="600" cy="200" r="72" />
      <circle cx="600" cy="200" r="4" fill="#fff" />
      <rect x="30" y="95" width="130" height="210" />
      <rect x="30" y="150" width="45" height="100" />
      <path d="M160 160a60 60 0 0 1 0 80" />
      <circle cx="117" cy="200" r="3" fill="#fff" />
      <rect x="1040" y="95" width="130" height="210" />
      <rect x="1125" y="150" width="45" height="100" />
      <path d="M1040 160a60 60 0 0 0 0 80" />
      <circle cx="1083" cy="200" r="3" fill="#fff" />
      <path d="M30 32a12 12 0 0 0 12-12M1158 20a12 12 0 0 0 12 12M30 368a12 12 0 0 1 12 12M1158 380a12 12 0 0 1 12-12" />
    </g>
  );
}

const YARD = 10; // px per yard; the field is 100 yards between end zones at x=100 and x=1100

function Gridiron() {
  const lines = Array.from({ length: 21 }, (_, i) => 100 + i * 5 * YARD);
  const hashes = Array.from({ length: 99 }, (_, i) => 100 + (i + 1) * YARD).filter((x) => (x - 100) % (5 * YARD) !== 0);
  return (
    <g>
      <rect className="endzone" x="0" y="0" width="100" height="260" />
      <rect className="endzone" x="1100" y="0" width="100" height="260" />
      <g stroke="#fff" strokeWidth="3">
        {lines.map((x) => <line key={x} x1={x} y1="0" x2={x} y2="260" />)}
      </g>
      <g stroke="#fff" strokeWidth="2">
        {hashes.map((x) => <g key={x}><line x1={x} y1="0" x2={x} y2="10" /><line x1={x} y1="250" x2={x} y2="260" /></g>)}
      </g>
    </g>
  );
}
