"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLeague } from "@/lib/data";
import { currentUser, supabaseServer } from "@/lib/supabase/server";

export async function joinLeague(form: FormData) {
  const slug = String(form.get("slug") ?? "");
  const name = String(form.get("display_name") ?? "").trim().slice(0, 30);
  const donation = Math.max(0, Math.min(1000, Number(form.get("donation") ?? 0) || 0));
  const user = await currentUser();
  if (!user) redirect(`/login?next=/l/${slug}/join`);
  const league = await getLeague(slug);
  if (!league) redirect("/");
  if (!name) redirect(`/l/${slug}/join?error=${encodeURIComponent("Add your name to join.")}`);
  if (league.current_round > league.start_round) redirect(`/l/${slug}/join`);

  const sb = await supabaseServer();
  const { data: entry, error } = await sb.from("entries")
    .insert({ league_id: league.id, user_id: user.id, display_name: name }).select("id").single();
  if (error && !error.message.includes("duplicate")) redirect(`/l/${slug}/join?error=${encodeURIComponent("Couldn't join. Try again.")}`);

  if (entry && donation > 0) {
    await sb.from("donations").insert({ league_id: league.id, entry_id: entry.id, amount_cents: Math.round(donation * 100) });
  }
  revalidatePath(`/l/${slug}`, "layout");
  if (donation > 0 && league.donation_url) redirect(league.donation_url);
  redirect(`/l/${slug}/pick`);
}
