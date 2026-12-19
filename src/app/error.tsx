"use client";
import Link from "next/link";
import { useEffect } from "react";

// Shown instead of a blank page when something fails while loading a page.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="wrap">
      <div className="card narrow">
        <h1 style={{ fontSize: 28 }}>Something went wrong</h1>
        <p className="muted">Sorry, this page didn&apos;t load. If the app was just updated, reload the page and try again. If it keeps happening, send us the code below.</p>
        {error.digest && <p className="small"><code>Error code: {error.digest}</code></p>}
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn" onClick={() => reset()}>Try again</button>
          <Link className="btn alt" href="/">Go home</Link>
        </div>
      </div>
    </main>
  );
}
