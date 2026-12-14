export type Sport = "Run" | "Ride" | "Swim" | "Other";

export type CachedActivity = {
  id: string;
  name: string;
  sport: Sport;
  start: string;
  distanceM: number;
  movingS: number;
  elevationM: number;
  location: string;
  url: string;
  /** Set when the provider has more than one account. */
  account?: string;
};

export type Feed = {
  source: "intervals" | "empty";
  updatedAt: string | null;
  stale: boolean;
  activities: CachedActivity[];
};

export type GithubAccount = {
  login: string;
  label: string;
  contributions: number;
  commits: number;
  pullRequests: number;
  reviews: number;
  issues: number;
};

export type GithubSnapshot = {
  updatedAt: string | null;
  stale: boolean;
  accounts: GithubAccount[];
};

/** Minimal KV surface so the worker runs on Cloudflare and in tests. */
export interface Kv {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface Env {
  FEED: Kv;
  /** Comma-separated. Defaults to the public site. */
  ALLOWED_ORIGINS?: string;
  /** Intervals.icu key for the personal account. Extra accounts use INTERVALS_API_KEY_<ID>. */
  INTERVALS_API_KEY?: string;
  /**
   * JSON array of accounts. Logins live here, not in code.
   * [{"id":"personal","label":"Personal","login":"..."}]
   * The token for an id is the secret GITHUB_TOKEN_<ID>.
   */
  GITHUB_ACCOUNTS?: string;
  /**
   * Optional JSON array. When omitted, INTERVALS_API_KEY is the only account.
   * [{"id":"personal","label":"Personal"},{"id":"work","label":"Work"}]
   */
  INTERVALS_ACCOUNTS?: string;
  /**
   * JSON array. The id is the Goodreads numeric user id, and the shelves must be public.
   * [{"id":"personal","label":"Personal","userId":"12345678"}]
   */
  GOODREADS_ACCOUNTS?: string;
  /** Secret. Without it the Last.fm source is skipped. */
  LASTFM_API_KEY?: string;
  /** Optional secret. Lets the Last.fm card embed a YouTube video of the top track. */
  YOUTUBE_API_KEY?: string;
  /** Secret. Shared secret Cloudflare sends in the cf-webhook-auth header. Unset means the alert relay rejects everything. */
  ALERT_WEBHOOK_SECRET?: string;
  /** Secret. GitHub token allowed to create issues in the alert repo. */
  ALERT_GITHUB_TOKEN?: string;
  /** owner/repo that receives alert issues. Defaults to adamsuk/activity-feed. */
  ALERT_GITHUB_REPO?: string;
  /** Last.fm username. Defaults to scotty-bob. */
  LASTFM_USER?: string;
}
