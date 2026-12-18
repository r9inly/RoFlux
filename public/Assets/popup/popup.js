document.addEventListener('DOMContentLoaded', () => {
    const REPO_URL = 'https://github.com/r9inly/RoFlux';
    const SETTINGS_URL = 'https://www.roblox.com/my/account?roflux=info#!/info';
    const $ = (id) => document.getElementById(id);
    const open = (url) => chrome.tabs.create({ url });
    const current = chrome.runtime.getManifest().version;

    $('version-label').textContent = `v${current}`;
    $('build-label').textContent = navigator.userAgent.includes('Firefox')
        ? 'Firefox build'
        : 'Chrome build';

    let releaseUrl = `${REPO_URL}/releases/latest`;

    $('settings-link').addEventListener('click', () => open(SETTINGS_URL));
    $('roblox-link').addEventListener('click', () =>
        open('https://www.roblox.com/home'),
    );
    $('releases-link').addEventListener('click', () => open(releaseUrl));
    $('issue-link').addEventListener('click', () =>
        open(`${REPO_URL}/issues/new`),
    );
    $('github-link').addEventListener('click', (event) => {
        event.preventDefault();
        open(REPO_URL);
    });

    function timeAgo(timestamp) {
        if (!timestamp) return '';
        const minutes = Math.round((Date.now() - timestamp) / 60000);
        if (minutes < 1) return 'just now';
        if (minutes < 60) return `${minutes} min ago`;
        const hours = Math.round(minutes / 60);
        if (hours < 24) return `${hours} h ago`;
        return `${Math.round(hours / 24)} d ago`;
    }

    function showUpdate(info, { failed = false } = {}) {
        const dot = $('update-dot');
        const title = $('update-title');
        const sub = $('update-sub');
        const actions = $('update-actions');

        if (!info) {
            if (!failed) return;
            dot.className = 'dot';
            title.textContent = "Couldn't check for updates";
            sub.textContent = 'Try again in a few minutes.';
            actions.hidden = true;
            return;
        }

        if (info.releaseUrl) releaseUrl = info.releaseUrl;
        const checked = timeAgo(info.checkedAt);

        if (info.store) {
            const download = $('download-link');
            download.hidden = true;
            if (info.updateAvailable) {
                dot.className = 'dot warn';
                title.textContent = info.latest
                    ? `Update ready: v${info.latest}`
                    : 'Update ready';
                sub.textContent = info.ready
                    ? 'Downloaded. Restart RoFlux to finish.'
                    : 'Downloading in the background…';
                $('update-link-text').textContent = 'Restart to update';
                $('update-link').onclick = (event) => {
                    event.preventDefault();
                    $('update-link-text').textContent = 'Restarting…';
                    chrome.runtime.sendMessage({ action: 'roflux:applyUpdate' }, () => {
                        void chrome.runtime.lastError;
                        window.close();
                    });
                };
                actions.hidden = false;
            } else {
                dot.className = 'dot good';
                title.textContent = "You're up to date";
                sub.textContent = `Updates install automatically${checked ? ` · checked ${checked}` : ''}`;
                actions.hidden = true;
            }
            return;
        }

        if (info.updateAvailable) {
            dot.className = 'dot warn';
            title.textContent = `Update available: v${info.latest}`;
            sub.textContent = `You have v${current}${checked ? ` · ${checked}` : ''}`;
            $('update-link-text').textContent = `Update to v${info.latest}`;
            $('update-link').onclick = (event) => {
                event.preventDefault();
                open(info.releaseUrl || releaseUrl);
            };
            const download = $('download-link');
            download.hidden = !info.downloadUrl || info.downloadUrl === info.releaseUrl;
            download.onclick = (event) => {
                event.preventDefault();
                open(info.downloadUrl);
            };
            actions.hidden = false;
        } else {
            dot.className = 'dot good';
            title.textContent = "You're up to date";
            sub.textContent = `Latest release${checked ? ` · checked ${checked}` : ''}`;
            actions.hidden = true;
        }
    }

    function checkNow() {
        const button = $('check-update');
        button.classList.add('spinning');
        button.disabled = true;
        chrome.runtime.sendMessage({ action: 'roflux:checkForUpdate' }, (info) => {
            void chrome.runtime.lastError;
            button.classList.remove('spinning');
            button.disabled = false;
            showUpdate(info, { failed: true });
        });
    }

    $('check-update').addEventListener('click', checkNow);

    chrome.storage.local.get('roflux_update_info', (stored) => {
        showUpdate(stored.roflux_update_info);
    });
    checkNow();

    // Whether RoFlux is running on the tab the popup was opened from.
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        void chrome.runtime.lastError;
        const dot = $('page-dot');
        const text = $('page-status-text');
        let host = '';
        try {
            host = new URL(tabs?.[0]?.url || '').hostname;
        } catch {
            host = '';
        }

        if (host === 'roblox.com' || host.endsWith('.roblox.com')) {
            dot.className = 'dot good';
            text.textContent = '';
            text.append('Active on ');
            const strong = document.createElement('strong');
            strong.textContent = host.replace(/^www\./, '');
            text.append(strong);
        } else {
            dot.className = 'dot';
            text.textContent = 'Open a Roblox page to use RoFlux';
        }
    });
});
