import { footballData } from "./football-data";
import type { SportsDataProvider } from "./types";

// Add NFL here once a data provider is chosen (for example SportsDataIO).
// Competitions with provider 'manual' are entered by hand in Supabase.
export const PROVIDERS: Record<string, SportsDataProvider> = {
  "football-data": footballData,
};
