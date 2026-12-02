/**
 * VESAWeb Worker: serves the Angular build (ASSETS binding with
 * single-page-application fallback, see wrangler.jsonc) and the API routes
 * the browser can't call directly.
 */
import type { Env } from './env';
import { handleLeagueSignup, LEAGUE_SIGNUP_PATH } from './league-signup';
import { proxyDiscord, proxyHuggingFace } from './proxies';

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    const huggingFace = proxyHuggingFace(request, url);
    if (huggingFace) {
      return huggingFace;
    }

    if (url.pathname === LEAGUE_SIGNUP_PATH) {
      return handleLeagueSignup(request, env);
    }

    const discord = proxyDiscord(request, url, env);
    if (discord) {
      return discord;
    }

    // Everything else is a static asset or an Angular route (SPA fallback).
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
