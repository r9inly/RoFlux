// Block experiences: a Block button on experience pages and on game cards.
// Blocked experiences are hidden from every list on Roblox (Home, Charts,
// search, recommendations, the sidebar) until you unblock them.
import { settings } from '../../core/settings/getSettings.js';
import { observeElement } from '../../core/observer.js';

export const BLOCKED_KEY = 'roflux_blocked_games';

const HIDDEN_CLASS = 'roflux-game-blocked';
const CARD_ROOTS = [
    'li.list-item',
    'li.game-card',
    '.grid-tile',
    '.grid-item-container',
    '.featured-grid-item-container',
    '.game-card-container',
    '[data-testid="game-tile"]',
    '.sdui-game-tile',
    '.roflux-game-card',
    '.roflux-quick-search-result',
    '.navbar-search-option',
    'nav li',
].join(', ');
// Rows where a hover button would get in the way (search suggestions, sidebar).
const NO_BUTTON =
    'nav, .navbar-search, .roflux-quick-search-result, .navbar-search-option';

let blocked = new Map();
let showCardButtons = true;
let scanQueued = false;

export async function getBlockedGames() {
    const { [BLOCKED_KEY]: list = [] } =
        await chrome.storage.local.get(BLOCKED_KEY);
    return Array.isArray(list) ? list : [];
}

export async function setBlocked(placeId, name, isBlocked) {
    const list = await getBlockedGames();
    const id = String(placeId);
    const next = list.filter((game) => String(game.placeId) !== id);
    if (isBlocked) next.unshift({ placeId: id, name, blockedAt: Date.now() });
    await chrome.storage.local.set({ [BLOCKED_KEY]: next });
}

function placeIdFromHref(href) {
    return /\/games\/(\d+)/.exec(href || '')?.[1] || null;
}

function cardName(root) {
    return (
        root
            .querySelector(
                '.game-card-name, [data-testid="game-tile-game-title"], .game-name, [title]',
            )
            ?.textContent?.trim() ||
        root.querySelector('a[href*="/games/"]')?.getAttribute('title') ||
        root.textContent.trim().split('\n')[0].slice(0, 60) ||
        'this experience'
    );
}

// --- toast with Undo ---------------------------------------------------
let toastTimer = null;
function showToast(message, undo) {
    let toast = document.querySelector('.roflux-block-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'roflux-block-toast';
        toast.setAttribute('role', 'status');
        document.body.appendChild(toast);
    }
    toast.replaceChildren();
    const text = document.createElement('span');
    text.textContent = message;
    toast.appendChild(text);
    if (undo) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Undo';
        button.addEventListener('click', () => {
            undo();
            toast.hidden = true;
        });
        toast.appendChild(button);
    }
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), 6000);
}

async function blockFromCard(placeId, name) {
    await setBlocked(placeId, name, true);
    showToast(`Blocked ${name}. It won't show up again.`, () =>
        setBlocked(placeId, name, false),
    );
}

// --- cards -------------------------------------------------------------
function addCardButton(root, placeId) {
    if (!showCardButtons || root.closest(NO_BUTTON)) return;
    if (root.querySelector(':scope > .roflux-block-card-button')) return;
    root.classList.add('roflux-blockable');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'roflux-block-card-button';
    const name = cardName(root);
    button.setAttribute('aria-label', `Block ${name}`);
    button.title = 'Block this experience';
    button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        blockFromCard(placeId, cardName(root));
    });
    root.appendChild(button);
}

function isShown(element) {
    return (
        !element.classList.contains(HIDDEN_CLASS) &&
        getComputedStyle(element).display !== 'none'
    );
}

// The box that takes up space in a row or grid. Some rows (like RoFlux's
// Continue row) wrap each card in an extra slot, and hiding only the card
// would leave an empty gap where it was.
function slotFor(root) {
    let slot = root;
    for (let i = 0; i < 4; i += 1) {
        const parent = slot.parentElement;
        if (!parent || parent === document.body) break;
        if (/^(UL|OL|NAV|MAIN|SECTION)$/.test(parent.tagName)) break;
        const others = [...parent.children].filter(
            (child) => child !== slot && isShown(child),
        );
        if (others.length) break;
        slot = parent;
    }
    return slot;
}

function hideCard(root, placeId) {
    const slot = slotFor(root);
    slot.dataset.rofluxPlaceId = placeId;
    slot.classList.add(HIDDEN_CLASS);
}

function processLink(link) {
    const placeId = placeIdFromHref(link.getAttribute('href'));
    if (!placeId) return;
    const root = link.closest(CARD_ROOTS);
    if (!root) return;
    root.dataset.rofluxPlaceId = placeId;
    if (blocked.has(placeId)) hideCard(root, placeId);
    else addCardButton(root, placeId);
}

function scan() {
    scanQueued = false;
    // Show cards that are no longer blocked.
    for (const hidden of document.querySelectorAll(`.${HIDDEN_CLASS}`)) {
        if (!blocked.has(hidden.dataset.rofluxPlaceId))
            hidden.classList.remove(HIDDEN_CLASS);
    }
    document.querySelectorAll('a[href*="/games/"]').forEach(processLink);
}

function queueScan() {
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(scan);
}

// --- experience page ---------------------------------------------------
function gamePageId() {
    return (
        /^\/(?:[a-z]{2}\/)?games\/(\d+)/.exec(location.pathname)?.[1] || null
    );
}

function gamePageName() {
    return (
        document.querySelector('.game-name, h1')?.textContent?.trim() ||
        'this experience'
    );
}

function renderGamePage() {
    const placeId = gamePageId();
    if (!placeId) return;
    const row = document.querySelector('ul.favorite-follow-vote-share');
    if (!row) return;
    const isBlocked = blocked.has(placeId);

    let item = row.querySelector('.roflux-block-game-container');
    if (!item) {
        item = document.createElement('li');
        item.className = 'roflux-block-game-container';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'roflux-block-game-button';
        const icon = document.createElement('span');
        icon.className = 'roflux-block-icon';
        icon.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.className = 'roflux-block-label';
        button.append(icon, label);
        button.addEventListener('click', () =>
            setBlocked(placeId, gamePageName(), !blocked.has(placeId)),
        );
        item.appendChild(button);
        const follow = row.querySelector('.game-follow-button-container');
        if (follow) follow.after(item);
        else row.appendChild(item);
    }
    const button = item.querySelector('button');
    button.setAttribute('aria-pressed', String(isBlocked));
    button.title = isBlocked
        ? 'Unblock so it shows up in lists again'
        : 'Hide this experience everywhere on Roblox';
    item.querySelector('.roflux-block-label').textContent = isBlocked
        ? 'Blocked'
        : 'Block';

    // Note above the page while blocked.
    const main = document.querySelector('.game-main-content');
    let note = document.querySelector('.roflux-blocked-note');
    if (isBlocked && main) {
        if (!note) {
            note = document.createElement('div');
            note.className = 'roflux-blocked-note';
            const text = document.createElement('span');
            text.textContent =
                "You blocked this experience, so it's hidden from Home, Charts, search and every other list.";
            const unblock = document.createElement('button');
            unblock.type = 'button';
            unblock.textContent = 'Unblock';
            unblock.addEventListener('click', () =>
                setBlocked(placeId, gamePageName(), false),
            );
            note.append(text, unblock);
            main.before(note);
        }
    } else note?.remove();
}

async function load() {
    const list = await getBlockedGames();
    blocked = new Map(list.map((game) => [String(game.placeId), game]));
    queueScan();
    renderGamePage();
}

export async function init() {
    if (!(await settings.blockGamesEnabled)) return;
    showCardButtons = (await settings.blockGamesCardButton) !== false;

    await load();
    observeElement('a[href*="/games/"]', processLink, { multiple: true });
    if (gamePageId())
        observeElement('ul.favorite-follow-vote-share', renderGamePage);

    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && BLOCKED_KEY in changes) load();
    });
}
