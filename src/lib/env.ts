// NEXT_PUBLIC_ values are written into the build, so each name must be spelled
// out in full here (Next.js can't inline process.env[name]).
const REQUIRED: Record<string, string | undefined> = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
};

/** Names of required settings that are missing from this build. */
export function missingEnv() {
  return Object.entries(REQUIRED).filter(([, v]) => !v?.trim()).map(([k]) => k);
}
