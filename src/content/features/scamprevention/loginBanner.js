import { observeElement } from '../../core/observer.js';

export function init() {
    chrome.storage.local.get({ loginBannerEnabled: true }, (settings) => {
        if (!settings.loginBannerEnabled) return;

        const hostname = window.location.hostname;
        if (hostname !== 'www.roblox.com' && hostname !== 'roblox.com') {
            return;
        }

        let interval;
        let observer;

        const stopTrying = () => {
            if (interval) clearInterval(interval);
            if (observer && typeof observer.disconnect === 'function')
                observer.disconnect();
        };

        const addBanner = () => {
            const loginWrapper = document.querySelector(
                '.login-content-wrapper',
            );

            if (!loginWrapper) {
                return;
            }

            if (document.querySelector('.roflux-login-banner')) {
                stopTrying();
                return;
            }

            const banner = document.createElement('div');
            banner.className = 'roflux-login-banner';
            Object.assign(banner.style, {
                backgroundColor: 'var(--roflux-container-background-color)',
                color: 'var(--roflux-main-text-color)',
                padding: '20px',
                marginBottom: '20px',
                textAlign: 'center',
                fontSize: '16px',
                fontWeight: '700',
                lineHeight: '1.5',
            });

            banner.textContent =
                'This is the real login page, if you do not see this banner when logging in then you are on a fake Roblox.com. This banner is added by RoFlux';

            loginWrapper.prepend(banner);
            stopTrying();
        };

        interval = setInterval(addBanner, 100);

        observer = observeElement('.login-content-wrapper', addBanner);
    });
}
