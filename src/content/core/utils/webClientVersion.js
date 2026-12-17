const STORAGE_KEY = 'roflux_webClientVersion';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const VERSION_REGEX = /^version-[0-9a-f]{16}$/;

let pendingVersion = null;

async function fetchWebClientVersion() {
    // Plain fetch on purpose: callRobloxApi adds Roblox auth headers
    // (x-bound-auth-token) when signed in, which this public CDN endpoint
    // rejects, so the version lookup (and every Builder Icon) broke.
    const response = await fetch(
        'https://clientsettingscdn.roblox.com/v2/client-version/WebClientApp',
        { credentials: 'omit' },
    ); // Verified
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const version = data?.clientVersionUpload;
    if (!VERSION_REGEX.test(version)) {
        throw new Error(`Unexpected web client version: ${version}`);
    }
    await chrome.storage.local.set({
        [STORAGE_KEY]: { version, fetchedAt: Date.now() },
    });
    return version;
}

async function resolveWebClientVersion() {
    const { [STORAGE_KEY]: cached } =
        await chrome.storage.local.get(STORAGE_KEY);
    const cachedVersion = VERSION_REGEX.test(cached?.version)
        ? cached.version
        : null;

    if (cachedVersion && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
        return cachedVersion;
    }

    try {
        return await fetchWebClientVersion();
    } catch (error) {
        if (cachedVersion) return cachedVersion;
        throw error;
    }
}

export function getWebClientVersion() {
    pendingVersion ??= resolveWebClientVersion().catch((error) => {
        pendingVersion = null;
        throw error;
    });
    return pendingVersion;
}

export async function getWebClientBaseUrl() {
    return `https://setup.rbxcdn.com/webclient/${await getWebClientVersion()}-RobloxWebClient`;
}
