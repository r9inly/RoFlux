import { getRegionData } from '../../regions.js';
import { SETTINGS_CONFIG } from '../settingConfig.js';
import { generateSettingsUI } from '../generateSettings.js';
import { initSettings, syncDonatorTier } from '../handlesettings.js';
import { buildSettingsPage } from './settingui.js';
import {
    updateContent,
    handleSearch,
    buttonData,
    applyTheme,
} from '../../../features/settings/index.js';
import { createBadgeSettings } from '../badgeSettings.js';
import DOMPurify from '../../packages/dompurify.js';
import { ts } from '../../locale/i18n.js';

let isSettingsPage = false;

const STATIC_SETTINGS_TAB_IDS = new Set([
    'info',
    'credits',
    'donatorPerks',
    'store',
    'changelogs',
    'accountStanding',
]);

function findStaticSettingsTab(hashKey) {
    const lowerHashKey = hashKey.toLowerCase();
    return buttonData.find((button) => {
        if (!STATIC_SETTINGS_TAB_IDS.has(button.id)) return false;
        return (
            button.id.toLowerCase() === lowerHashKey ||
            button.text.toLowerCase() === lowerHashKey
        );
    });
}

function isKnownSettingsTab(tab) {
    if (!tab) return false;

    const normalizedTab = tab.toLowerCase();
    if (normalizedTab === 'search') return true;
    if (findStaticSettingsTab(normalizedTab)) return true;

    return Object.keys(SETTINGS_CONFIG).some(
        (key) => key.toLowerCase() === normalizedTab,
    );
}

function getRequestedSettingsTab() {
    const urlParams = new URLSearchParams(window.location.search);
    const rofluxTab = urlParams.get('roflux');
    const hashTab = decodeURIComponent(
        window.location.hash.replace('#!/', '').replace('#!', ''),
    );

    if (rofluxTab?.toLowerCase() === 'search' && urlParams.has('q')) {
        return 'search';
    }

    if (isKnownSettingsTab(rofluxTab)) return rofluxTab;
    if (isKnownSettingsTab(hashTab)) return hashTab;

    return 'info';
}

async function isFunStuffTabEnabled() {
    return new Promise((resolve) => {
        chrome.storage.local.get('FunStuffEnabled', (settings) => {
            resolve(settings.FunStuffEnabled === true);
        });
    });
}

export async function checkRoFluxPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const rofluxTab = urlParams.get('roflux');

    if (!rofluxTab) {
        isSettingsPage = false;
        return;
    }

    document.body.classList.add('roflux-settings-loading');

    syncDonatorTier().catch(() => {});

    let regionData = { regions: {}, continents: {} };
    const regionDataPromise = getRegionData().catch((err) => {
        console.error('Settings: Failed to load region data.', err);
        return regionData;
    });

    const containerMain = document.querySelector('main.container-main');
    if (!containerMain) {
        return;
    }

    isSettingsPage = true;

    async function loadTabContent(hashKey) {
        if (!hashKey) hashKey = 'info';

        const requestedHashKey = hashKey;
        const requestedLowerHashKey = requestedHashKey.toLowerCase();
        const funStuffBlocked =
            requestedLowerHashKey === 'funstuff' &&
            !(await isFunStuffTabEnabled());
        if (funStuffBlocked) hashKey = 'info';

        document
            .querySelectorAll('#unified-menu .menu-option-content')
            .forEach((el) => {
                el.classList.remove('active');
                el.removeAttribute('aria-current');
            });

        let targetMenuLink = document.querySelector(
            `#unified-menu li[id="${hashKey.toLowerCase()}-tab"] a.menu-option-content`,
        );
        if (!targetMenuLink) {
            const capitalizedHash =
                hashKey.charAt(0).toUpperCase() + hashKey.slice(1);
            targetMenuLink = document.querySelector(
                `#unified-menu li[data-text="${capitalizedHash}"] a.menu-option-content, #unified-menu li[data-section="${capitalizedHash}"] a.menu-option-content`,
            );
        }

        if (targetMenuLink) {
            targetMenuLink.classList.add('active');
            targetMenuLink.setAttribute('aria-current', 'page');
        } else {
            console.warn(
                `Menu link for hashKey "${hashKey}" not found. Defaulting to info tab.`,
            );
            const infoLink = document.querySelector(
                `#unified-menu li[id="info-tab"] a.menu-option-content`,
            );
            if (infoLink) {
                infoLink.classList.add('active');
                infoLink.setAttribute('aria-current', 'page');
            }
        }

        const contentContainer = document.querySelector('#content-container');
        if (!contentContainer) {
            console.error('Content container not found in loadTabContent.');
            return;
        }

        const searchInput = document.getElementById('settings-search-input');
        if (searchInput) {
            searchInput.value = '';
        }

        const lowerHashKey = hashKey.toLowerCase();
        if (funStuffBlocked) {
            const newUrl = new URL(window.location.href);
            if (newUrl.searchParams.get('roflux') !== 'info') {
                newUrl.searchParams.set('roflux', 'info');
                history.replaceState(null, '', newUrl.pathname + newUrl.search);
            }
        }

        const settingsConfigKey = Object.keys(SETTINGS_CONFIG).find(
            (k) => k.toLowerCase() === lowerHashKey,
        );

        contentContainer.innerHTML = '';

        const staticButtonInfo = findStaticSettingsTab(lowerHashKey);

        if (staticButtonInfo) {
            await updateContent(staticButtonInfo, contentContainer);
        } else if (lowerHashKey === 'search') {
            const urlParams = new URLSearchParams(window.location.search);
            const query = urlParams.get('q');
            if (query) {
                const searchInput = document.getElementById(
                    'settings-search-input',
                );
                if (searchInput) searchInput.value = query;
                handleSearch({ target: { value: query } });
            } else {
                contentContainer.innerHTML = DOMPurify.sanitize(
                    `<div id="settings-content" style="padding: 15px; text-align: center; color: var(--roflux-main-text-color);">${ts('settings.search.minLength')}</div>`,
                );
                contentContainer.appendChild(createSearchExamples());
            }
        } else if (settingsConfigKey && SETTINGS_CONFIG[settingsConfigKey]) {
            const settingsContent = document.createElement('div');
            settingsContent.id = 'setting-section-content';
            settingsContent.style.cssText = 'padding: 5px; width: 100%;';
            settingsContent.appendChild(
                generateSettingsUI(settingsConfigKey, regionData.regions),
            );
            contentContainer.appendChild(settingsContent);

            const settingsContentElement = contentContainer.querySelector(
                '#setting-section-content',
            );
            if (settingsContentElement) {
                initSettings(settingsContentElement);
                await applyTheme();
            }
        } else {
            console.warn(
                'Unknown hashKey for content:',
                hashKey,
                'Falling back to info page.',
            );
            const infoButtonData = buttonData.find(
                (b) => b.text.toLowerCase() === 'info',
            );
            if (infoButtonData) {
                await updateContent(infoButtonData, contentContainer);
            }
        }

        if (lowerHashKey === 'profile') {
            await createBadgeSettings(contentContainer);
        }
    }

    async function handleHashChange() {
        await loadTabContent(getRequestedSettingsTab());
    }

    window.addEventListener('hashchange', handleHashChange, false);

    const debouncedSearch = (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    };

    const { rofluxHeader, settingsContainer } = await buildSettingsPage({
        handleSearch: (event) => handleSearch(event, regionData.regions),
        debounce: debouncedSearch,
        loadTabContent,
        buttonData,
        REGIONS: regionData.regions,
        initSettings,
    });

    if (rofluxHeader && settingsContainer) {
        const unifiedMenu = document.getElementById('unified-menu');
        await loadTabContent(getRequestedSettingsTab());
        await applyTheme();

        regionDataPromise.then((loadedRegionData) => {
            regionData = loadedRegionData;

            const currentTab = new URLSearchParams(window.location.search).get(
                'roflux',
            );
            const hasRegionSettings =
                currentTab &&
                Object.keys(SETTINGS_CONFIG).some(
                    (key) => key.toLowerCase() === currentTab.toLowerCase(),
                );
            if (hasRegionSettings) {
                loadTabContent(currentTab).catch((error) =>
                    console.warn(
                        'RoFlux: Failed to refresh settings region data.',
                        error,
                    ),
                );
            }
        });
    }
}

// Example searches under the empty search box, so people know they can type
// what they want instead of a setting's exact name.
const SEARCH_EXAMPLES = [
    'make roblox faster',
    'stop scams',
    'save robux',
    'notify me',
    'hide ads',
    'dark theme',
    'old roblox look',
    'streaming',
];

function createSearchExamples() {
    const wrap = document.createElement('div');
    wrap.className = 'roflux-search-examples';
    const label = document.createElement('span');
    label.textContent = 'Try searching for what you want:';
    wrap.appendChild(label);
    for (const example of SEARCH_EXAMPLES) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'roflux-search-example';
        chip.textContent = example;
        chip.addEventListener('click', () => {
            const input = document.getElementById('settings-search-input');
            if (input) input.value = example;
            handleSearch({ target: { value: example } });
        });
        wrap.appendChild(chip);
    }
    return wrap;
}
