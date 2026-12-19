import { SiteHeader } from "@/components/SiteHeader";
import { sendMagicLink } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; sent?: string; error?: string }> }) {
  const { next = "/", sent, error } = await searchParams;
  return (
    <>
      <SiteHeader />
      <main className="wrap">
        <div className="card narrow">
          <h1 style={{ fontSize: 30 }}>Sign in</h1>
          {sent ? (
            <p>Check your email. We sent you a link that signs you straight in.</p>
          ) : (
            <form action={sendMagicLink}>
              <p className="muted small">No password needed. We&apos;ll email you a sign-in link.</p>
              <input type="hidden" name="next" value={next} />
              <label htmlFor="email">Email</label>
              <input id="email" name="email" type="email" required autoComplete="email" />
              {error && <p className="error">Couldn&apos;t send the link. Check the address and try again.</p>}
              <div className="row" style={{ marginTop: 16 }}><button className="btn">Email me a link</button></div>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
