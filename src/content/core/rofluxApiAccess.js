// RoFlux fork: requests to Valra's API (apis.rovalra.com / www.rovalra.com) are
// switched off. Its terms don't allow other extensions to use it. Features that
// depend on it fail gracefully with the "disabled" response below. To use your own
// backend later, point the base URLs in api.js and background.js at it and
// return true from isRofluxApiEnabled().
export const ROFLUX_API_HARD_DISABLED = true;
export const ROFLUX_API_ENABLED_KEY = 'rofluxApiEnabled';
export const ROFLUX_API_DISABLED_MESSAGE =
    'The online API is not available in RoFlux.';

let cachedEnabled;
let pendingRead = null;

if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local' || !changes[ROFLUX_API_ENABLED_KEY]) return;
        cachedEnabled = changes[ROFLUX_API_ENABLED_KEY].newValue !== false;
    });
}

export async function isRofluxApiEnabled() {
    if (ROFLUX_API_HARD_DISABLED) return false;
    if (cachedEnabled !== undefined) return cachedEnabled;
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return true;

    pendingRead ??= new Promise((resolve) => {
        chrome.storage.local.get({ [ROFLUX_API_ENABLED_KEY]: true }, (r) => {
            cachedEnabled = r?.[ROFLUX_API_ENABLED_KEY] !== false;
            pendingRead = null;
            resolve(cachedEnabled);
        });
    });
    return pendingRead;
}

export async function setRofluxApiEnabled(enabled) {
    cachedEnabled = enabled !== false;
    await chrome.storage.local.set({
        [ROFLUX_API_ENABLED_KEY]: cachedEnabled,
    });
}

export function isRofluxApiRequest(options) {
    return (
        options?.isRofluxApi === true &&
        (ROFLUX_API_HARD_DISABLED || (options.subdomain ?? 'apis') === 'apis')
    );
}

export function createRofluxApiDisabledResponse() {
    return new Response(
        JSON.stringify({
            error: 'roflux_api_disabled',
            message: ROFLUX_API_DISABLED_MESSAGE,
        }),
        {
            status: 403,
            statusText: 'RoFlux API Disabled',
            headers: { 'Content-Type': 'application/json' },
        },
    );
}
