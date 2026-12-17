// Where the RoFlux API lives. Change ROFLUX_API_ORIGIN after deploying the
// Cloudflare Worker in /api (or to your own domain later).
export const ROFLUX_API_ORIGIN = 'https://roflux-api.r9inly.workers.dev';
export const ROFLUX_API_HOST = new URL(ROFLUX_API_ORIGIN).hostname;

export function rofluxApiUrl(path = '') {
    return `${ROFLUX_API_ORIGIN}${path}`;
}
