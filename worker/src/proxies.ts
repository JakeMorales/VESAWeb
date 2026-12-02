import type { Env } from './env';
import { matchPrefix } from './http';

/**
 * Transitional: HuggingFace stays the data source for scrims and league
 * results until they move to Nhost. proxy.conf.json mirrors these for ng serve.
 */
const HF_ROUTES: Record<string, string> = {
  '/hf-api': 'https://huggingface.co/api/datasets/VESA-apex/apex-scrims',
  '/hf-resolve': 'https://huggingface.co/datasets/VESA-apex/apex-scrims/raw/main',
  '/hf-league-api': 'https://huggingface.co/api/datasets/VESA-apex/apex-league',
  '/hf-league-resolve': 'https://huggingface.co/datasets/VESA-apex/apex-league/raw/main',
};

// Edge-cache TTL for HuggingFace responses, to stay under upstream rate limits.
const HF_CACHE_TTL_SECONDS = 300;

const DISCORD_PREFIX = '/discord-api';
const DISCORD_TARGET = 'https://discord.com/api';

/** Returns a response for a HuggingFace route, or null if `url` isn't one. */
export function proxyHuggingFace(request: Request, url: URL): Promise<Response> | Response | null {
  const prefix = Object.keys(HF_ROUTES).find((p) => matchPrefix(url.pathname, p));
  if (!prefix) {
    return null;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405 });
  }
  const target = HF_ROUTES[prefix] + url.pathname.slice(prefix.length) + url.search;
  return fetch(target, {
    method: request.method,
    cf: { cacheEverything: true, cacheTtl: HF_CACHE_TTL_SECONDS },
  });
}

/** Returns a response for a /discord-api route, or null if `url` isn't one. */
export function proxyDiscord(request: Request, url: URL, env: Env): Promise<Response> | null {
  if (!matchPrefix(url.pathname, DISCORD_PREFIX)) {
    return null;
  }
  const target = DISCORD_TARGET + url.pathname.slice(DISCORD_PREFIX.length) + url.search;
  const headers = new Headers();
  const contentType = request.headers.get('Content-Type');
  if (contentType) {
    headers.set('Content-Type', contentType);
  }
  if (env.DISCORD_BOT_TOKEN) {
    headers.set('Authorization', `Bot ${env.DISCORD_BOT_TOKEN}`);
  }
  return fetch(target, {
    method: request.method,
    headers,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
  });
}
