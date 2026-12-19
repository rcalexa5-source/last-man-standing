"use client";
import { useEffect, useState } from "react";

/** Shows a time in the viewer's own time zone (the server only knows UTC). */
export function LocalTime({ iso, fallback = "To be confirmed" }: { iso: string | null; fallback?: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (iso)
      setText(new Date(iso).toLocaleString(undefined, { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }));
  }, [iso]);
  if (!iso) return <>{fallback}</>;
  return <time dateTime={iso}>{text ?? new Date(iso).toUTCString()}</time>;
}
