"use server";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";

const MESSAGES: Record<string, string> = {
  round_locked: "Too late, this round has locked.",
  team_already_used: "You've already used that team.",
  team_not_playing: "That team isn't playing this round.",
  entry_not_alive: "You're out of this league.",
  not_your_entry: "Please sign in again.",
};

export async function makePick(slug: string, entryId: string, teamId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const sb = await supabaseServer();
  // All rules are checked again inside the database function.
  const { error } = await sb.rpc("make_pick", { p_entry: entryId, p_team: teamId });
  if (error) {
    const key = Object.keys(MESSAGES).find((k) => error.message.includes(k));
    return { ok: false, error: key ? MESSAGES[key] : "Couldn't save your pick. Try again." };
  }
  revalidatePath(`/l/${slug}`, "layout");
  return { ok: true };
}
