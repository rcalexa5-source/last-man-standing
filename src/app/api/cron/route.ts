import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { settleLeagues } from "@/lib/settle";
import { syncCompetitions } from "@/lib/sync";

export const dynamic = "force-dynamic";

// Runs on a schedule (see vercel.json): pulls fixtures and results, then
// settles any league whose current round has finished.
export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET || request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const sb = supabaseAdmin();
    const synced = await syncCompetitions(sb);
    const settled = await settleLeagues(sb);
    return NextResponse.json({ synced, settled });
  } catch (e) {
    console.error("Cron failed", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
