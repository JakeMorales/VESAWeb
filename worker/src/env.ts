/** Bindings, vars and secrets the Worker reads (see wrangler.jsonc). */
export interface Env {
  /** The Angular build (assets binding, SPA fallback). */
  ASSETS: Fetcher;
  /** Secret: lets /discord-api make authenticated Discord calls. */
  DISCORD_BOT_TOKEN?: string;
  /** Secret: the whole Google service-account key JSON. */
  GOOGLE_SERVICE_ACCOUNT_KEY?: string;
  /** Var: spreadsheet the website's league signups are appended to. */
  LEAGUE_SIGNUP_SHEET_ID?: string;
  /** Var: tab in that spreadsheet; defaults to "Discord Submittals". */
  LEAGUE_SIGNUP_SHEET_TAB?: string;
}
