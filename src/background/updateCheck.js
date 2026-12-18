// Keeps RoFlux up to date.
//
// Store installs (Chrome Web Store / Edge Add-ons add `update_url` to the
// installed manifest): the browser downloads new versions by itself. We ask it
// to check, and when one is downloaded the popup offers "Restart to update",
// which reloads the extension so the new version applies right away.
//
// Manual installs (GitHub zip): checks the latest GitHub release and links to it.

const RELEASES_URL = 'https://api.github.com/repos/r9inly/RoFlux/releases/latest';
const STORAGE_KEY = 'roflux_update_info';
const ALARM_NAME = 'roflux-update-check';
const CHECK_EVERY_MINUTES = 6 * 60;

function parseVersion(version) {
    return String(version || '')
        .replace(/^v/i, '')
        .split('.')
        .map((part) => parseInt(part, 10) || 0);
}

export function isNewerVersion(latest, current) {
    const a = parseVersion(latest);
    const b = parseVersion(current);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
        if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
    }
    return false;
}

async function setBadge(updateAvailable) {
    try {
        await chrome.action.setBadgeText({ text: updateAvailable ? 'NEW' : '' });
        if (updateAvailable) {
            await chrome.action.setBadgeBackgroundColor({ color: '#f4f4f5' });
            await chrome.action.setBadgeTextColor?.({ color: '#0b0b0c' });
        }
    } catch {
        // Badge is cosmetic; ignore failures.
    }
}

export function isStoreInstall() {
    return 'update_url' in chrome.runtime.getManifest();
}

async function saveInfo(info) {
    await chrome.storage.local.set({ [STORAGE_KEY]: info });
    await setBadge(info.updateAvailable);
    return info;
}

async function checkStoreUpdate(current) {
    const stored = (await chrome.storage.local.get(STORAGE_KEY))[STORAGE_KEY];
    // An update Chrome already downloaded stays ready until we restart.
    if (stored?.store && stored.ready && isNewerVersion(stored.latest, current)) {
        return stored;
    }
    let result;
    try {
        result = await chrome.runtime.requestUpdateCheck();
    } catch {
        return stored?.store ? stored : null;
    }
    const status = result?.status ?? result;
    if (status === 'throttled') return stored?.store ? stored : null;
    const latest = result?.version || current;
    return saveInfo({
        store: true,
        current,
        latest,
        updateAvailable: status === 'update_available',
        ready: false,
        checkedAt: Date.now(),
    });
}

export async function checkForUpdate() {
    const current = chrome.runtime.getManifest().version;
    if (isStoreInstall()) return checkStoreUpdate(current);
    try {
        const response = await fetch(RELEASES_URL, {
            headers: { Accept: 'application/vnd.github+json' },
            cache: 'no-store',
        }); // Verified
        if (!response.ok) return null;
        const release = await response.json();
        const latest = String(release.tag_name || '').replace(/^v/i, '');
        const isFirefox = navigator.userAgent.includes('Firefox');
        const asset = (release.assets || []).find((a) =>
            a.name.toLowerCase().includes(isFirefox ? 'firefox' : 'chrome'),
        );
        const info = {
            current,
            latest,
            updateAvailable: isNewerVersion(latest, current),
            releaseUrl: release.html_url,
            downloadUrl: asset?.browser_download_url || release.html_url,
            checkedAt: Date.now(),
        };
        return saveInfo(info);
    } catch {
        return null;
    }
}

export function initUpdateCheck() {
    if (chrome.alarms) {
        chrome.alarms.create(ALARM_NAME, {
            delayInMinutes: 1,
            periodInMinutes: CHECK_EVERY_MINUTES,
        });
        chrome.alarms.onAlarm.addListener((alarm) => {
            if (alarm.name === ALARM_NAME) checkForUpdate();
        });
    }
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (message?.action === 'roflux:applyUpdate') {
            sendResponse({ ok: true });
            // Reloading installs the version the browser already downloaded.
            setTimeout(() => chrome.runtime.reload(), 150);
            return false;
        }
        if (message?.action !== 'roflux:checkForUpdate') return false;
        checkForUpdate().then(sendResponse);
        return true;
    });
    // Store installs: the browser has downloaded a new version.
    chrome.runtime.onUpdateAvailable?.addListener((details) => {
        saveInfo({
            store: true,
            current: chrome.runtime.getManifest().version,
            latest: details?.version || '',
            updateAvailable: true,
            ready: true,
            checkedAt: Date.now(),
        });
    });
    // A just-installed newer version clears an old badge.
    chrome.storage.local.get(STORAGE_KEY).then((stored) => {
        const info = stored[STORAGE_KEY];
        const current = chrome.runtime.getManifest().version;
        setBadge(!!info && isNewerVersion(info.latest, current));
    });
}
