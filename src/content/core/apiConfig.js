// Where the RoFlux API lives. Change ROFLUX_API_ORIGIN after deploying the
// Cloudflare Worker in /api (or to your own domain later).
export const ROFLUX_API_ORIGIN = 'https://roflux-api.darkwintersupport.workers.dev';
// Client ID of your Roblox OAuth app (Creator Dashboard > OAuth 2.0 Apps).
// Leave empty to use only the backup "favorite a game" sign-in.
export const ROBLOX_OAUTH_CLIENT_ID = '';
export const ROFLUX_API_HOST = new URL(ROFLUX_API_ORIGIN).hostname;

export function rofluxApiUrl(path = '') {
    return `${ROFLUX_API_ORIGIN}${path}`;
}
