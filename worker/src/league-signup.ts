import { GoogleSheetsClient, type SheetCell } from '@vesa-gg/core/web';
import type { Env } from './env';
import { jsonResponse } from './http';

export const LEAGUE_SIGNUP_PATH = '/api/league-signup';
// Team Name, Scheduling, Comp Exp, Returning Players, 7 cols x 3 players, Additional Comments.
const LEAGUE_SIGNUP_COLUMNS = 26;
const DEFAULT_TAB = 'Discord Submittals';

// One client per isolate, so its access token is reused across requests.
let cached: { key: string; client: GoogleSheetsClient } | null = null;

function sheetsClient(serviceAccountKeyJson: string): GoogleSheetsClient {
  if (cached?.key !== serviceAccountKeyJson) {
    cached = {
      key: serviceAccountKeyJson,
      client: new GoogleSheetsClient(JSON.parse(serviceAccountKeyJson)),
    };
  }
  return cached.client;
}

function isRow(value: unknown): value is SheetCell[] {
  return (
    Array.isArray(value) &&
    value.length === LEAGUE_SIGNUP_COLUMNS &&
    value.every((cell) => typeof cell === 'string' || typeof cell === 'number')
  );
}

/**
 * Appends one row to the league signup sheet, in the column order the
 * Discord bot's /league-signup writes (see DEPLOYMENT.md). The
 * service-account key is a Worker secret and never reaches the browser.
 */
export async function handleLeagueSignup(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405);
  }
  if (!env.GOOGLE_SERVICE_ACCOUNT_KEY || !env.LEAGUE_SIGNUP_SHEET_ID) {
    return jsonResponse({ success: false, error: 'League signup is not configured on this environment' }, 503);
  }

  let payload: { row?: unknown };
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ success: false, error: 'Invalid JSON body' }, 400);
  }
  if (!isRow(payload.row)) {
    const got = Array.isArray(payload.row) ? `${payload.row.length} values` : typeof payload.row;
    return jsonResponse(
      { success: false, error: `Expected ${LEAGUE_SIGNUP_COLUMNS} text or number values, got ${got}` },
      400,
    );
  }

  try {
    const tab = env.LEAGUE_SIGNUP_SHEET_TAB || DEFAULT_TAB;
    await sheetsClient(env.GOOGLE_SERVICE_ACCOUNT_KEY).appendRow(env.LEAGUE_SIGNUP_SHEET_ID, `${tab}!A1`, [
      new Date().toISOString(),
      ...payload.row,
    ]);
    return jsonResponse({ success: true });
  } catch (err) {
    console.error('League signup failed', err);
    return jsonResponse({ success: false, error: 'Failed to write signup to sheet' }, 502);
  }
}
