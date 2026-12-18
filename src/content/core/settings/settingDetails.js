// Extra detail on setting cards: a "Recommended" pill, a "Shows up on" row
// with a small page sketch that highlights where the setting changes things,
// and a "Recommended setup" card that switches on every recommended setting.
import { SETTINGS_CONFIG } from './settingConfig.js';
import {
    getSettingPlace,
    isRecommended,
    RECOMMENDED_SETTINGS,
} from './settingPlaces.js';
import { handleSaveSettings, loadSettings } from './handlesettings.js';
import { addTooltip } from '../ui/tooltip.js';
import {
    BLOCKED_KEY,
    getBlockedGames,
    setBlocked,
} from '../../features/sitewide/blockGames.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let categoryOf = null;

function getCategory(settingName) {
    if (!categoryOf) {
        categoryOf = new Map();
        for (const [key, category] of Object.entries(SETTINGS_CONFIG)) {
            for (const name of Object.keys(category.settings || {}))
                categoryOf.set(name, key);
        }
    }
    return categoryOf.get(settingName);
}

function rect(x, y, w, h, className) {
    const el = document.createElementNS(SVG_NS, 'rect');
    el.setAttribute('x', x);
    el.setAttribute('y', y);
    el.setAttribute('width', w);
    el.setAttribute('height', h);
    el.setAttribute('rx', 1.5);
    el.setAttribute('class', className);
    return el;
}

// 72x46 sketch of a Roblox page: top bar, sidebar, header, content, side.
function createPageSketch(area) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 72 46');
    svg.setAttribute('class', 'roflux-place-sketch');
    svg.setAttribute('aria-hidden', 'true');

    const parts = {
        frame: [0, 0, 72, 46],
        topbar: [0, 0, 72, 7],
        sidebar: [0, 7, 14, 39],
        header: [17, 10, 52, 9],
        main: [17, 22, 36, 21],
        side: [56, 22, 13, 21],
    };
    svg.appendChild(rect(...parts.frame, 'sketch-frame'));
    for (const key of ['topbar', 'sidebar', 'header', 'main', 'side']) {
        const on =
            area === key ||
            area === 'whole' ||
            (area === 'main' && key === 'header');
        svg.appendChild(rect(...parts[key], on ? 'sketch-on' : 'sketch-off'));
    }
    if (area === 'popup') {
        svg.appendChild(rect(0, 0, 72, 46, 'sketch-dim'));
        svg.appendChild(rect(20, 10, 32, 24, 'sketch-on'));
    }
    return svg;
}

function resolveUrl(url) {
    if (!url) return null;
    const me = document.querySelector('meta[name="user-data"]')?.dataset.userid;
    if (url.includes('{me}')) return me ? url.replace('{me}', me) : null;
    return url;
}

export function createRecommendedPill() {
    const pill = document.createElement('span');
    pill.className = 'roflux-pill recommended';
    pill.textContent = 'Recommended';
    addTooltip(
        pill,
        'Most people keep this on. It helps without changing how Roblox works.',
    );
    return pill;
}

export function createPlaceRow(settingName) {
    const place = getSettingPlace(settingName, getCategory(settingName));
    if (!place) return null;

    const row = document.createElement('div');
    row.className = 'roflux-setting-place';

    if (place.area === 'background') {
        row.classList.add('is-background');
        const text = document.createElement('span');
        text.textContent =
            'Works in the background. Nothing on the page changes.';
        row.appendChild(text);
        return row;
    }

    row.appendChild(createPageSketch(place.area));

    const text = document.createElement('div');
    text.className = 'roflux-setting-place-text';
    const label = document.createElement('span');
    label.className = 'roflux-setting-place-label';
    label.textContent = 'Shows up on';
    text.appendChild(label);

    const url = resolveUrl(place.url);
    const name = document.createElement(url ? 'a' : 'span');
    name.className = 'roflux-setting-place-name';
    name.textContent = place.detail
        ? `${place.page}, ${place.detail}`
        : place.page;
    if (url) {
        name.href = url;
        name.target = '_blank';
        name.rel = 'noopener';
        name.title = 'Open in a new tab';
    }
    text.appendChild(name);
    row.appendChild(text);
    return row;
}

export function decorateSettingCard(container, controls, settingName) {
    if (isRecommended(settingName)) {
        const label = controls.querySelector('label');
        if (label) label.after(createRecommendedPill());
        else controls.prepend(createRecommendedPill());
    }
    const row = createPlaceRow(settingName);
    if (row) container.appendChild(row);
    if (settingName === 'blockGamesEnabled')
        container.appendChild(createBlockedList());
}

// List of blocked experiences with Unblock buttons.
function createBlockedList() {
    const wrap = document.createElement('div');
    wrap.className = 'roflux-blocked-manager';

    async function render() {
        const list = await getBlockedGames();
        wrap.replaceChildren();
        const heading = document.createElement('div');
        heading.className = 'roflux-blocked-heading';
        heading.textContent = list.length
            ? `Blocked experiences (${list.length})`
            : "You haven't blocked any experiences. Use the Block button on an experience page.";
        wrap.appendChild(heading);
        if (!list.length) return;

        const items = document.createElement('ul');
        items.className = 'roflux-blocked-items';
        for (const game of list) {
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.href = `/games/${game.placeId}`;
            link.target = '_blank';
            link.rel = 'noopener';
            link.textContent = game.name || `Experience ${game.placeId}`;
            const when = document.createElement('span');
            when.className = 'roflux-blocked-date';
            when.textContent = game.blockedAt
                ? new Date(game.blockedAt).toLocaleDateString()
                : '';
            const unblock = document.createElement('button');
            unblock.type = 'button';
            unblock.textContent = 'Unblock';
            unblock.addEventListener('click', () =>
                setBlocked(game.placeId, game.name, false),
            );
            item.append(link, when, unblock);
            items.appendChild(item);
        }
        wrap.appendChild(items);
    }

    render();
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && BLOCKED_KEY in changes && wrap.isConnected)
            render();
    });
    return wrap;
}

function findDef(name) {
    for (const category of Object.values(SETTINGS_CONFIG)) {
        if (category.settings?.[name]) return category.settings[name];
    }
    return null;
}

// Card at the top of the RoFlux tab.
export function createRecommendedSetupCard() {
    const card = document.createElement('div');
    card.className = 'setting roflux-recommended-setup';

    const title = document.createElement('div');
    title.className = 'roflux-recommended-title';
    title.textContent = 'Recommended setup';

    const body = document.createElement('div');
    body.className = 'setting-description';
    body.textContent = 'Checking your settings…';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'roflux-recommended-button';
    button.textContent = 'Turn on recommended';
    button.hidden = true;

    const list = document.createElement('ul');
    list.className = 'roflux-recommended-list';

    card.append(title, body, list, button);

    const names = RECOMMENDED_SETTINGS.filter((name) => {
        const def = findDef(name);
        return def && !def.hidden && def.type === 'checkbox';
    });

    async function refresh() {
        const current = await loadSettings();
        const off = names.filter((name) => current[name] !== true);
        list.replaceChildren(
            ...off.map((name) => {
                const item = document.createElement('li');
                item.textContent = findDef(name).label;
                return item;
            }),
        );
        if (!off.length) {
            body.textContent = `All ${names.length} recommended settings are on.`;
            button.hidden = true;
        } else {
            body.textContent = `${names.length - off.length} of ${names.length} recommended settings are on. These are off:`;
            button.hidden = false;
            button.textContent = `Turn on ${off.length} recommended`;
        }
        return off;
    }

    button.addEventListener('click', async () => {
        button.disabled = true;
        const off = await refresh();
        for (const name of off) {
            await handleSaveSettings(name, true);
            document.dispatchEvent(
                new CustomEvent('roflux:settingSaved', {
                    detail: { name, value: true },
                }),
            );
            const input = document.getElementById(name);
            if (input && input.type === 'checkbox') input.checked = true;
        }
        button.disabled = false;
        await refresh();
        body.textContent += ' Reload Roblox pages to see the changes.';
    });

    refresh().catch(() => {
        body.textContent =
            'Could not read your settings. Reopen this page to try again.';
    });
    return card;
}
