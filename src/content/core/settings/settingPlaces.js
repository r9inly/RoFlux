// Extra detail for every setting card: where on Roblox the setting shows up
// (page name, a link to go look, and which part of the page it changes), which
// settings RoFlux recommends, and plain-language searches ("make it faster",
// "stop scams") that find the right settings even without their exact name.

// Areas drawn in the little page preview on each setting card.
// topbar | sidebar | header | main | side | whole | popup | background
const CATEGORY_PLACES = {
    Marketplace: { page: 'Item pages', url: '/catalog', area: 'main' },
    Games: { page: 'Experience pages', url: '/charts', area: 'main' },
    Profile: { page: 'Profiles', url: '/users/{me}/profile', area: 'header' },
    Home: { page: 'Home', url: '/home', area: 'main' },
    Communities: { page: 'Community pages', url: '/communities', area: 'main' },
    Avatar: { page: 'Avatar editor', url: '/my/avatar', area: 'main' },
    transactions: { page: 'Transactions', url: '/transactions', area: 'main' },
    Trading: { page: 'Trades', url: '/trades', area: 'main' },
    Plus: { page: 'Across the site', url: null, area: 'whole' },
    Navigation: { page: 'Top bar', url: '/home', area: 'topbar' },
    Miscellaneous: { page: 'Across the site', url: null, area: 'whole' },
    AntiAccountTracking: {
        page: 'Your account',
        url: null,
        area: 'background',
    },
    WebsiteCustomization: { page: 'Every page', url: '/home', area: 'whole' },
    Play: { page: 'Roblox web client', url: null, area: 'main' },
    PublicDeveloper: {
        page: 'Creator Hub and item pages',
        url: null,
        area: 'main',
    },
};

// First match wins. `test` runs on the setting's key.
const PLACE_OVERRIDES = [
    {
        test: /^blockGames/,
        place: {
            page: 'Every list of experiences',
            url: '/home',
            area: 'main',
        },
    },
    {
        test: /^commandPalette/,
        place: { page: 'Any page, with Ctrl+K', url: null, area: 'popup' },
    },
    {
        test: /sidebar/i,
        place: { page: 'Sidebar', url: '/home', area: 'sidebar' },
    },
    {
        test: /^(browserNotifications|unfriendDetector|playtimeEnabled|Serverdata|settingChangeNote|spoofAs|incidentTracking)/,
        place: {
            page: 'Works in the background',
            url: null,
            area: 'background',
        },
    },
    {
        test: /^streamermode$/,
        place: { page: 'Every page', url: '/home', area: 'whole' },
    },
    {
        test: /^loginBanner/,
        place: { page: 'Login page', url: null, area: 'main' },
    },
    {
        test: /^(SaveLotsRobux|EnableRobuxAfterPurchase|confirmTrade|bonusItem)/,
        place: {
            page: 'Purchase and confirm popups',
            url: null,
            area: 'popup',
        },
    },
    {
        test: /^(heroUnits|recentlyViewed)/,
        place: { page: 'Marketplace', url: '/catalog', area: 'main' },
    },
    {
        test: /^(QuickPlay|wideGameTileStats|thumbnailAiDisclosure)/,
        place: {
            page: 'Experience cards everywhere',
            url: '/charts',
            area: 'main',
        },
    },
    {
        test: /^(Server|HidePrivateServers|PrivateQuickLink|recentServers|TotalServers|OldestVersion|autoFriendsAllowed|PreferredRegion|whatamIJoining)/,
        place: {
            page: 'Experience pages',
            detail: 'Servers tab',
            url: '/charts',
            area: 'main',
        },
    },
    {
        test: /^(hiddenBadges|badge|freeBadgeQuota)/,
        place: {
            page: 'Experience pages',
            detail: 'Badges',
            url: '/charts',
            area: 'main',
        },
    },
    {
        test: /^(EnableDevProducts|storeSaleFilter|shopWidgets|shopOffers)/,
        place: {
            page: 'Experience pages',
            detail: 'Store tab',
            url: '/charts',
            area: 'main',
        },
    },
    {
        test: /^(friendRequest|hideIgnoreAllRequests|bulkUnfriend)/,
        place: { page: 'Friends page', url: '/users/friends', area: 'main' },
    },
    {
        test: /^(bulkBadgeRemover|PrivateServerBulk|bulkLeaveGroups|bulkUnblock)/,
        place: { page: 'Lists you manage', url: null, area: 'main' },
    },
    {
        test: /^(disableThumbnail|cssfixes|modernIcons|richRobloxLinks|sidebarVerifiedBadge)/,
        place: { page: 'Every page', url: '/home', area: 'whole' },
    },
    {
        test: /^(friendsNavbar|messagesNavbar|hideFriendRequestCount|hideMessageCount|topbarLayout|moreRobuxDigits|privacyToggles|accountSwitcher|betaPrograms|removeDownload|quickSearch|searchHistory|GroupFunds|voiceBan|ageKids|hideRoFluxSettingsNavbar)/,
        place: { page: 'Top bar', url: '/home', area: 'topbar' },
    },
];

// Settings RoFlux suggests turning on. "Turn on recommended" switches on the
// ones that are off.
export const RECOMMENDED_SETTINGS = [
    'PreferredRegionEnabled',
    'ServerlistmodificationsEnabled',
    'ServerFilterEnabled',
    'whatamIJoiningEnabled',
    'recentServersEnabled',
    'gameLiveStatsEnabled',
    'updateHistoryEnabled',
    'profileHistoryEnabled',
    'mutualFriendsEnabled',
    'friendsSinceEnabled',
    'lastOnlineEnabled',
    'AccurateContinueEnabled',
    'pinnedFriendsEnabled',
    'quickSearchEnabled',
    'commandPaletteEnabled',
    'priceWatchButtonEnabled',
    'betterGraphsEnabled',
    'totalspentEnabled',
    'spendingEnabled',
    'tradeValuesEnabled',
    'tradePreviewEnabled',
    'reducePlusAds',
    'loginBannerEnabled',
    'cssfixesEnabled',
];

const RECOMMENDED = new Set(RECOMMENDED_SETTINGS);

export function isRecommended(settingName) {
    return RECOMMENDED.has(settingName);
}

// Plain-language searches. Any of `words` in the search finds `settings`.
export const SEARCH_INTENTS = [
    {
        words: [
            'fast',
            'faster',
            'speed',
            'lag',
            'laggy',
            'slow',
            'performance',
            'ping',
        ],
        settings: [
            'PreferredRegionEnabled',
            'ServerFilterEnabled',
            'whatamIJoiningEnabled',
            'ServerlistmodificationsEnabled',
            'cssfixesEnabled',
        ],
    },
    {
        words: [
            'safe',
            'safety',
            'scam',
            'scams',
            'scammer',
            'phishing',
            'protect',
            'security',
            'fake',
        ],
        settings: [
            'loginBannerEnabled',
            'tradeRiskEnabled',
            'botdataEnabled',
            'streamermode',
            'idVerificationBadgeEnabled',
            'ageVerificationBadgeEnabled',
        ],
    },
    {
        words: [
            'save',
            'saving',
            'cheap',
            'cheaper',
            'deal',
            'deals',
            'discount',
            'sale',
            'price',
        ],
        settings: [
            'SaveLotsRobuxEnabledv1',
            'priceWatchButtonEnabled',
            'shopOffersEnabled',
            'storeSaleFilterEnabled',
            'priceFloorEnabled',
            'PlusPrivateServerTooltipEnabled',
        ],
    },
    {
        words: [
            'notify',
            'notification',
            'notifications',
            'alert',
            'alerts',
            'remind',
        ],
        settings: [
            'browserNotificationsEnabled',
            'unfriendDetectorEnabled',
            'priceWatchButtonEnabled',
            'userSniperEnabled',
            'updateChangelogHeaderEnabled',
        ],
    },
    {
        words: [
            'clean',
            'cleaner',
            'clutter',
            'minimal',
            'declutter',
            'simple',
            'simpler',
            'annoying',
        ],
        settings: [
            'reducePlusAds',
            'HideAddFriendsButton',
            'removeDownloadButton',
            'hidePlayInBrowserEnabled',
            'hideMessageCountEnabled',
            'hideFriendRequestCountEnabled',
        ],
    },
    {
        words: ['old', 'classic', 'nostalgia', 'nostalgic', 'retro', '2016'],
        settings: [
            'roblox2016ThemeEnabled',
            'legacyThemeSwitcherEnabled',
            'useOldRofluxLogo',
            'revertLogo',
        ],
    },
    {
        words: [
            'invisible',
            'offline',
            'stream',
            'streaming',
            'streamer',
            'youtube',
            'record',
        ],
        settings: ['streamermode', 'spoofAsOffline', 'spoofAsStudio'],
    },
    {
        words: ['money', 'spent', 'spend', 'budget', 'dollars', 'usd'],
        settings: [
            'totalspentEnabled',
            'spendingEnabled',
            'robuxFiatEstimatesEnabled',
            'TotalSpentGamesEnabled',
            'revenueEnabled',
        ],
    },
    {
        words: ['block', 'blocked', 'blacklist', 'mute', 'unwanted', 'hide'],
        settings: ['blockGamesEnabled'],
    },
    {
        words: [
            'shortcut',
            'shortcuts',
            'keyboard',
            'hotkey',
            'hotkeys',
            'ctrl',
        ],
        settings: ['commandPaletteEnabled'],
    },
    {
        words: [
            'stats',
            'statistics',
            'numbers',
            'analytics',
            'players',
            'graph',
        ],
        settings: [
            'gameLiveStatsEnabled',
            'creatorStatsEnabled',
            'betterGraphsEnabled',
            'updateHistoryEnabled',
            'groupPlaceVisitsEnabled',
        ],
    },
];

const INTENT_BY_WORD = new Map();
for (const intent of SEARCH_INTENTS) {
    for (const word of intent.words) {
        const list = INTENT_BY_WORD.get(word) || new Map();
        // Settings listed first in an intent rank a little higher.
        intent.settings.forEach((name, index) =>
            list.set(name, Math.max(list.get(name) || 0, 1 - index * 0.05)),
        );
        INTENT_BY_WORD.set(word, list);
    }
}

// How strongly a search's words point at this setting through an intent.
export function intentScore(settingName, queryWords) {
    let hits = 0;
    for (const word of queryWords) {
        hits += INTENT_BY_WORD.get(word)?.get(settingName) || 0;
    }
    return hits;
}

export function getSettingPlace(settingName, categoryKey) {
    for (const override of PLACE_OVERRIDES) {
        if (override.test.test(settingName)) return override.place;
    }
    return CATEGORY_PLACES[categoryKey] || null;
}
