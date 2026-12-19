import Link from "next/link";
import { currentUser } from "@/lib/supabase/server";

export function Logo() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#fff" />
      <path d="M20 8l7 5-3 8h-8l-3-8z" fill="#0f4d32" />
      <path d="M13 13l-6 3M27 13l6 3M16 21l-4 7M24 21l4 7" stroke="#0f4d32" strokeWidth="2" />
    </svg>
  );
}

export async function TopBar() {
  const user = await currentUser();
  return (
    <div className="top">
      <Link href="/" className="brand"><Logo />Last Man Standing</Link>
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

export async function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="site">
      <div className="wrap">
        <TopBar />
        {children}
      </div>
    </header>
  );
}
