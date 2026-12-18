// "Watch price" button on catalog and bundle pages. Watched items are checked
// in the background (src/background/notifications.js) and you get a browser
// notification when the lowest price drops.
import { observeElement } from '../../core/observer.js';
import { getCatalogItemFromUrl } from '../../core/idExtractor.js';
import { settings } from '../../core/settings/getSettings.js';
import { callRobloxApiJson } from '../../core/api.js';

const WATCH_KEY = 'roflux_price_watch';
const MAX_WATCHED = 200;
const ROW_CLASS = 'roflux-watch-row';

async function getWatchList() {
    const { [WATCH_KEY]: list = [] } =
        await chrome.storage.local.get(WATCH_KEY);
    return Array.isArray(list) ? list : [];
}

async function getCurrentPrice(item) {
    const data = await callRobloxApiJson({
        subdomain: 'catalog',
        endpoint: '/v1/catalog/items/details',
        method: 'POST',
        body: { items: [{ itemType: item.itemType, id: Number(item.id) }] },
        noCache: true,
    }).catch(() => null);
    const details = data?.data?.[0];
    if (!details)
        return { name: document.title.replace(/ - Roblox$/, ''), price: 0 };
    return {
        name: details.name,
        price: Number(details.lowestPrice) || Number(details.price) || 0,
    };
}

function sameItem(a, b) {
    return String(a.id) === String(b.id) && a.type === b.itemType;
}

async function render(row, item) {
    const list = await getWatchList();
    const watched = list.find((entry) => sameItem(entry, item));
    const alertsOn =
        (await settings.browserNotificationsEnabled) &&
        (await settings.priceDropNotificationsEnabled) !== false;

    row.replaceChildren();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'roflux-watch-button';
    button.setAttribute('aria-pressed', String(Boolean(watched)));

    const icon = document.createElement('span');
    icon.className = 'roflux-watch-icon';
    icon.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = watched ? 'Watching price' : 'Watch price';
    button.append(icon, label);
    row.appendChild(button);

    const note = document.createElement('span');
    note.className = 'roflux-watch-note';
    if (watched && watched.price) {
        note.textContent = `Alerts when it drops below ${watched.price.toLocaleString()} Robux`;
    } else if (watched) {
        note.textContent = 'Alerts when a price shows up or drops';
    } else {
        note.textContent = 'Get a notification when the price drops';
    }
    row.appendChild(note);

    if (watched && !alertsOn) {
        const warn = document.createElement('span');
        warn.className = 'roflux-watch-note roflux-watch-warn';
        warn.textContent =
            'Turn on Browser Notifications and Price Drops in RoFlux settings to get alerts.';
        row.appendChild(warn);
    }

    button.addEventListener('click', async () => {
        button.disabled = true;
        const current = await getWatchList();
        let next;
        if (current.some((entry) => sameItem(entry, item))) {
            next = current.filter((entry) => !sameItem(entry, item));
        } else {
            const { name, price } = await getCurrentPrice(item);
            next = [
                {
                    id: String(item.id),
                    type: item.itemType,
                    name,
                    price,
                    addedAt: Date.now(),
                },
                ...current,
            ].slice(0, MAX_WATCHED);
        }
        await chrome.storage.local.set({ [WATCH_KEY]: next });
        render(row, item);
    });
}

export async function init() {
    if (!(await settings.priceWatchButtonEnabled)) return;
    const item = getCatalogItemFromUrl();
    if (!item || item.isHidden) return;

    observeElement('.price-row-container', (priceRow) => {
        const parent = priceRow.parentElement;
        if (!parent || parent.querySelector(`.${ROW_CLASS}`)) return;
        const row = document.createElement('div');
        row.className = ROW_CLASS;
        priceRow.after(row);
        render(row, item);
    });
}
