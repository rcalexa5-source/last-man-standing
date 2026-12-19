"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { slugify } from "@/lib/urls";

const Schema = z.object({
  name: z.string().trim().min(2).max(40),
  club_name: z.string().trim().max(60),
  display_name: z.string().trim().min(1).max(30),
  start: z.string().regex(/^[0-9a-f-]{36}:\d+$/),
  prize: z.string().trim().max(80),
  donation: z.coerce.number().min(0).max(1000),
  goal: z.coerce.number().min(0).max(1_000_000),
  donation_url: z.union([z.literal(""), z.string().url().startsWith("https://")]),
  draw_rule: z.enum(["out", "survive"]),
  all_out_rule: z.enum(["rollback", "split"]),
});

export async function createLeague(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/leagues/new");
  const parsed = Schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(`/leagues/new?error=${encodeURIComponent("Please check the form: " + parsed.error.issues[0].path.join("."))}`);
  const v = parsed.data;
  const [competition_id, round] = v.start.split(":");
  const sb = await supabaseServer();
  const slug = `${slugify(v.name)}-${Math.random().toString(36).slice(2, 6)}`;

  const { data: league, error } = await sb.from("leagues").insert({
    competition_id, owner_id: user.id, slug, name: v.name, club_name: v.club_name,
    start_round: Number(round), current_round: Number(round), prize: v.prize,
    suggested_donation_cents: Math.round(v.donation * 100), fundraising_goal_cents: Math.round(v.goal * 100),
    donation_url: v.donation_url || null, draw_rule: v.draw_rule, all_out_rule: v.all_out_rule,
  }).select("id, slug").single();
  if (error || !league) redirect(`/leagues/new?error=${encodeURIComponent("Couldn't create the league. Try again.")}`);

  await sb.from("entries").insert({ league_id: league.id, user_id: user.id, display_name: v.display_name });
  redirect(`/l/${league.slug}/invite`);
}
