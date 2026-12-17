// Checks GitHub for a newer RoFlux release and shows a badge on the toolbar
// icon. The popup reads the stored result and offers an "Update" button.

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

export async function checkForUpdate() {
    const current = chrome.runtime.getManifest().version;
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
        await chrome.storage.local.set({ [STORAGE_KEY]: info });
        await setBadge(info.updateAvailable);
        return info;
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
        if (message?.action !== 'roflux:checkForUpdate') return false;
        checkForUpdate().then(sendResponse);
        return true;
    });
    // A just-installed newer version clears an old badge.
    chrome.storage.local.get(STORAGE_KEY).then((stored) => {
        const info = stored[STORAGE_KEY];
        const current = chrome.runtime.getManifest().version;
        setBadge(!!info && isNewerVersion(info.latest, current));
    });
}
