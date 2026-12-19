import type { Metadata } from "next";
import "@fontsource/archivo/600.css";
import "@fontsource/archivo/800.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./globals.css";
import { missingEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "Last Man Standing",
  description: "Pick one team a week. Last one standing wins. Free to play, raising money for clubs.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const missing = missingEnv();
  return (
    <html lang="en">
      <body>
        {missing.length ? (
          <main className="wrap">
            <div className="card narrow">
              <h1 style={{ fontSize: 28 }}>Setup isn&apos;t finished</h1>
              <p>These environment variables are missing from this deployment:</p>
              <ul>{missing.map((m) => <li key={m}><code>{m}</code></li>)}</ul>
              <p className="muted small">Add them in Vercel under Settings, Environment Variables (tick Production), then redeploy.</p>
            </div>
          </main>
        ) : children}
      </body>
    </html>
  );
}
