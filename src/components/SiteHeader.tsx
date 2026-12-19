import Link from "next/link";
import { FieldLines, Logo, type Sport } from "@/components/Field";
import { currentUser } from "@/lib/supabase/server";

export async function TopBar({ sport }: { sport: Sport }) {
  const user = await currentUser();
  return (
    <div className="top">
      <Link href="/" className="brand"><Logo sport={sport} />Last Man Standing</Link>
      <nav>
        <Link href="/leagues/new">Create a league</Link>
        {user ? (
          <form action="/auth/signout" method="post"><button className="btn alt" style={{ color: "#fff", borderColor: "#ffffff55", minHeight: 40, padding: "6px 12px" }}>Sign out</button></form>
        ) : (
          <Link href="/login">Sign in</Link>
        )}
      </nav>
    </div>
  );
}

export async function SiteHeader({ children, sport = "soccer" }: { children?: React.ReactNode; sport?: Sport }) {
  return (
    <header className="site">
      <FieldLines sport={sport} />
      <div className="wrap">
        <TopBar sport={sport} />
        {children}
      </div>
    </header>
  );
}
