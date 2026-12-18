const localeCache = new Map();

async function loadLocale(code) {
    if (!localeCache.has(code)) {
        localeCache.set(
            code,
            fetch(chrome.runtime.getURL(`public/Assets/locales/${code}.json`))
                .then((res) => res.json())
                .catch(() => ({})),
        );
    }
    return localeCache.get(code);
}

async function t(key, values = {}) {
    const { rofluxLanguage, roflux_autolang } =
        await chrome.storage.local.get(['rofluxLanguage', 'roflux_autolang']);
    const lang =
        rofluxLanguage === 'auto' ? roflux_autolang : rofluxLanguage;
    const lookup = (obj) =>
        key.split('.').reduce((node, part) => node?.[part], obj);

    let text;
    if (lang && lang !== 'en') text = lookup(await loadLocale(lang));
    if (typeof text !== 'string') text = lookup(await loadLocale('en'));
    if (typeof text !== 'string') return key;
    return text.replace(/\{\{(\w+)\}\}/g, (_, k) => values[k] ?? '');
}

const CHECK_INTERVAL = 60 * 1000;
const STATE_KEY = 'roflux_notifications_state';
const PINNED_KEY = 'roflux_pinned_friends';
const ICON_URL = 'public/Assets/icon-128.png';
const ROLIMONS_ENDPOINT = '/v1/rolimons/limiteds';
const ROLIMONS_TTL = 10 * 60 * 1000;
const WATCH_KEY = 'roflux_price_watch';
const PRICE_CHECK_EVERY = 5 * 60 * 1000;
const SETTING_DEFAULTS = {
    browserNotificationsEnabled: false,
    tradeNotificationsEnabled: true,
    friendNotificationsEnabled: true,
    priceDropNotificationsEnabled: true,
};

let api;
let interval = null;
let rolimons = { items: null, fetchedAt: 0 };

async function hasPermission() {
    return chrome.permissions.contains({ permissions: ['notifications'] });
}

async function getEnabled() {
    const settings = await chrome.storage.local.get(SETTING_DEFAULTS);
    const on = settings.browserNotificationsEnabled && (await hasPermission());
    return {
        trades: on && settings.tradeNotificationsEnabled,
        friends: on && settings.friendNotificationsEnabled,
        prices: on && settings.priceDropNotificationsEnabled,
    };
}

function notify(id, title, message) {
    chrome.notifications.create(id, {
        type: 'basic',
        iconUrl: chrome.runtime.getURL(ICON_URL),
        title,
        message,
    });
}

async function getJson(options) {
    const res = await api(options);
    return res.ok ? res.json() : null;
}

async function getRolimonsItems() {
    if (Date.now() - rolimons.fetchedAt > ROLIMONS_TTL) {
        const json = await getJson({
            subdomain: 'apis',
            endpoint: ROLIMONS_ENDPOINT,
            isRofluxApi: true,
        }).catch(() => null);
        if (json?.items)
            rolimons = { items: json.items, fetchedAt: Date.now() };
    }
    return rolimons.items || {};
}

function getOfferTotals(offer, items, robux) {
    return (offer?.items || []).reduce(
        (totals, item) => {
            const data = items[item.itemTarget?.targetId];
            const rap = Number(data?.rap || item.recentAveragePrice) || 0;
            totals.rap += rap;
            totals.value += Number(data?.default_price ?? rap) || 0;
            return totals;
        },
        { value: robux, rap: robux },
    );
}

async function getTradeDiff(tradeId, partnerId) {
    const trade = await getJson({
        subdomain: 'trades',
        endpoint: `/v2/trades/${tradeId}`,
    });
    if (!trade) return null;
    const items = await getRolimonsItems();
    const partnerIsA =
        String(trade.participantAOffer?.user?.id) === String(partnerId);
    const mine = partnerIsA ? trade.participantBOffer : trade.participantAOffer;
    const theirs = partnerIsA
        ? trade.participantAOffer
        : trade.participantBOffer;
    const give = getOfferTotals(mine, items, Number(mine?.robux) || 0);
    const get = getOfferTotals(
        theirs,
        items,
        Math.floor((Number(theirs?.robux) || 0) * 0.7),
    );
    return { value: get.value - give.value, rap: get.rap - give.rap };
}

function signed(number) {
    return `${number < 0 ? '-' : '+'}${Math.abs(number).toLocaleString('en-US')}`;
}

async function checkTrades(seen) {
    const data = await getJson({
        subdomain: 'trades',
        endpoint: '/v1/trades/Inbound?limit=10&sortOrder=Desc',
    });
    if (!data?.data) return seen;
    const ids = data.data.map((trade) => trade.id);
    if (seen) {
        for (const trade of data.data) {
            if (seen.includes(trade.id)) continue;
            const from = await t('notifications.tradeFrom', {
                name: trade.user.displayName || trade.user.name,
            });
            const diff = await getTradeDiff(trade.id, trade.user.id).catch(
                () => null,
            );
            const stats = diff
                ? await t('notifications.tradeStats', {
                      value: signed(diff.value),
                      rap: signed(diff.rap),
                  })
                : '';
            notify(
                `roflux-trade-${trade.id}`,
                await t('notifications.newTrade'),
                stats ? `${from}\n${stats}` : from,
            );
        }
    }
    return [...new Set([...ids, ...(seen || [])])].slice(0, 50);
}

async function checkFriends(previous) {
    const { [PINNED_KEY]: pinned = [] } =
        await chrome.storage.local.get(PINNED_KEY);
    if (!pinned.length) return {};
    const data = await getJson({
        subdomain: 'presence',
        endpoint: '/v1/presence/users',
        method: 'POST',
        body: { userIds: pinned.map(Number) },
    });
    if (!data?.userPresences) return previous;

    const playing = {};
    const joined = [];
    for (const presence of data.userPresences) {
        if (presence.userPresenceType !== 2 || !presence.rootPlaceId) continue;
        playing[presence.userId] = presence.rootPlaceId;
        if (previous && previous[presence.userId] !== presence.rootPlaceId)
            joined.push(presence);
    }
    if (!joined.length) return playing;

    const users = await getJson({
        subdomain: 'users',
        endpoint: '/v1/users',
        method: 'POST',
        body: {
            userIds: joined.map((p) => p.userId),
            excludeBannedUsers: false,
        },
    });
    const names = Object.fromEntries(
        (users?.data || []).map((u) => [u.id, u.displayName || u.name]),
    );
    for (const presence of joined) {
        notify(
            `roflux-game-${presence.rootPlaceId}-${presence.userId}`,
            await t('notifications.friendPlaying', {
                name: names[presence.userId] || presence.userId,
            }),
            presence.lastLocation || (await t('notifications.unknownGame')),
        );
    }
    return playing;
}

// Watched items (added with the Watch Price button on item pages): alert
// when the lowest price goes down.
async function checkPrices(lastCheck) {
    if (lastCheck && Date.now() - lastCheck < PRICE_CHECK_EVERY) return lastCheck;
    const { [WATCH_KEY]: watch = [] } = await chrome.storage.local.get(WATCH_KEY);
    if (!Array.isArray(watch) || !watch.length) return Date.now();

    const updated = [...watch];
    for (let start = 0; start < watch.length; start += 100) {
        const chunk = watch.slice(start, start + 100);
        const data = await getJson({
            subdomain: 'catalog',
            endpoint: '/v1/catalog/items/details',
            method: 'POST',
            body: {
                items: chunk.map((item) => ({
                    itemType: item.type,
                    id: Number(item.id),
                })),
            },
        }).catch(() => null);
        for (const details of data?.data || []) {
            const index = updated.findIndex(
                (item) =>
                    String(item.id) === String(details.id) &&
                    item.type === details.itemType,
            );
            if (index < 0) continue;
            const item = updated[index];
            const price =
                Number(details.lowestPrice) || Number(details.price) || 0;
            if (!price) continue;
            const before = Number(item.price) || 0;
            if (before && price < before) {
                const percent = Math.round(((before - price) / before) * 100);
                notify(
                    `roflux-price-${item.type}-${item.id}-${Date.now()}`,
                    await t('notifications.priceDrop', {
                        name: details.name || item.name,
                    }),
                    await t('notifications.priceDropDetail', {
                        before: before.toLocaleString('en-US'),
                        after: price.toLocaleString('en-US'),
                        percent,
                    }),
                );
            }
            updated[index] = {
                ...item,
                name: details.name || item.name,
                price,
                checkedAt: Date.now(),
            };
        }
    }
    await chrome.storage.local.set({ [WATCH_KEY]: updated });
    return Date.now();
}

async function check() {
    const enabled = await getEnabled();
    const { [STATE_KEY]: state = {} } =
        await chrome.storage.local.get(STATE_KEY);

    if (enabled.trades) state.trades = await checkTrades(state.trades);
    else delete state.trades;

    if (enabled.friends) state.friends = await checkFriends(state.friends);
    else delete state.friends;

    if (enabled.prices) state.prices = await checkPrices(state.prices);
    else delete state.prices;

    await chrome.storage.local.set({ [STATE_KEY]: state });
}

function onClicked(id) {
    const [, type, placeId, itemId] = id.split('-');
    const url =
        type === 'trade'
            ? 'https://www.roblox.com/trades'
            : type === 'price'
              ? `https://www.roblox.com/${placeId === 'Bundle' ? 'bundles' : 'catalog'}/${itemId}`
              : `https://www.roblox.com/games/${placeId}`;
    chrome.tabs.create({ url });
    chrome.notifications.clear(id);
}

export async function syncNotifications() {
    const granted = await hasPermission();
    if (granted && !chrome.notifications.onClicked.hasListener(onClicked))
        chrome.notifications.onClicked.addListener(onClicked);

    const { trades, friends, prices } = await getEnabled();
    const enabled = trades || friends || prices;
    if (enabled && !interval) {
        interval = setInterval(() => check().catch(() => {}), CHECK_INTERVAL);
        check().catch(() => {});
    } else if (!enabled && interval) {
        clearInterval(interval);
        interval = null;
        chrome.storage.local.remove(STATE_KEY);
    }
}

export function setupNotifications(callApi) {
    api = callApi;
    chrome.storage.onChanged.addListener((changes, namespace) => {
        if (
            namespace === 'local' &&
            [...Object.keys(SETTING_DEFAULTS), WATCH_KEY].some(
                (key) => key in changes,
            )
        )
            syncNotifications();
    });
    chrome.permissions.onAdded.addListener(syncNotifications);
    chrome.permissions.onRemoved.addListener(syncNotifications);
    syncNotifications();
}
