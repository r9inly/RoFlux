// Site layout: the RoFlux look (slim sidebar, centered search, panels) and the
// "Choose your look" picker that lets people pick between RoFlux, Classic
// Roblox (2016) and the normal Roblox look.
import { settings } from '../../core/settings/getSettings.js';
import { handleSaveSettings } from '../../core/settings/handlesettings.js';
import { observeElement } from '../../core/observer.js';

const LOOK_SETTING = 'rofluxLook';
const CLASSIC_SETTING = 'roblox2016ThemeEnabled';
const PICKED_KEY = 'roflux_look_picked';
const ACTIVE_CLASS = 'roflux-look-active';
const SUPPORTED_HOSTS = new Set(['www.roblox.com', 'roblox.com']);
// Pages where a popup would get in the way.
const NO_PICKER_PATHS = ['/login', '/signup', '/newlogin', '/account/signupredir'];

let initialized = false;

function applyLook(look) {
    const root = document.documentElement;
    if (look === 'flux' && SUPPORTED_HOSTS.has(location.hostname)) {
        root.dataset.rofluxLook = 'flux';
        markActiveLink();
    } else {
        delete root.dataset.rofluxLook;
    }
}

// Highlights the sidebar row for the page you're on.
function markActiveLink() {
    const links = document.querySelectorAll(
        '.left-nav nav > ul > li:not(:first-child) > a[href]',
    );
    if (!links.length) return;
    const here = location.pathname.toLowerCase();
    let best = null;
    let bestLength = 0;
    for (const link of links) {
        let path;
        try {
            path = new URL(link.href, location.origin).pathname.toLowerCase();
        } catch {
            continue;
        }
        path = path.replace(/\/+$/, '');
        if (!path || path === '/') continue;
        const matches = here === path || here.startsWith(`${path}/`);
        if (matches && path.length > bestLength) {
            best = link;
            bestLength = path.length;
        }
    }
    for (const link of links)
        link.classList.toggle(ACTIVE_CLASS, link === best);
}

async function currentChoice() {
    const [look, classic] = await Promise.all([
        settings[LOOK_SETTING],
        settings[CLASSIC_SETTING],
    ]);
    if (classic) return 'classic';
    return look === 'flux' ? 'flux' : 'roblox';
}

const LOOKS = [
    {
        value: 'flux',
        name: 'RoFlux look',
        text: 'Slim sidebar, search in the middle, pages in rounded panels.',
    },
    {
        value: 'classic',
        name: 'Classic Roblox',
        text: 'Roblox the way it looked in 2016. Always light.',
    },
    {
        value: 'roblox',
        name: 'Roblox look',
        text: 'The site as Roblox made it, with RoFlux features added.',
    },
];

function preview(value) {
    const box = document.createElement('div');
    box.className = `roflux-look-preview roflux-look-preview-${value}`;
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = `
        <div class="rlp-top"><span class="rlp-logo"></span><span class="rlp-links"></span><span class="rlp-search"></span></div>
        <div class="rlp-body">
            <div class="rlp-side"><span></span><span></span><span></span><span></span></div>
            <div class="rlp-main">
                <div class="rlp-hero"></div>
                <div class="rlp-row"><span></span><span></span><span></span><span></span></div>
            </div>
        </div>`;
    return box;
}

async function saveChoice(choice) {
    const wasClassic = Boolean(await settings[CLASSIC_SETTING]);
    const nowClassic = choice === 'classic';
    await handleSaveSettings(LOOK_SETTING, choice === 'flux' ? 'flux' : 'roblox');
    if (wasClassic !== nowClassic)
        await handleSaveSettings(CLASSIC_SETTING, nowClassic);
    await chrome.storage.local.set({ [PICKED_KEY]: true });
    applyLook(choice === 'flux' ? 'flux' : 'roblox');
    // The 2016 look is loaded with the page, so switching it needs a reload.
    if (wasClassic !== nowClassic) location.reload();
}

export async function openLookPicker() {
    if (document.querySelector('.roflux-look-picker')) return;
    let selected = await currentChoice();

    const overlay = document.createElement('div');
    overlay.className = 'roflux-look-picker';
    overlay.innerHTML = `
        <div class="roflux-look-dialog" role="dialog" aria-modal="true" aria-labelledby="roflux-look-title">
            <h2 id="roflux-look-title">Choose your look</h2>
            <p class="roflux-look-sub">You can change this any time in RoFlux settings, under Website Customization.</p>
            <div class="roflux-look-options" role="radiogroup"></div>
            <div class="roflux-look-actions">
                <button type="button" class="roflux-look-later">Not now</button>
                <button type="button" class="roflux-look-confirm">Use this look</button>
            </div>
        </div>`;

    const list = overlay.querySelector('.roflux-look-options');
    const cards = LOOKS.map((look) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'roflux-look-option';
        card.setAttribute('role', 'radio');
        card.dataset.value = look.value;
        card.append(preview(look.value));
        const name = document.createElement('strong');
        name.textContent = look.name;
        const text = document.createElement('span');
        text.textContent = look.text;
        card.append(name, text);
        card.addEventListener('click', () => select(look.value));
        list.append(card);
        return card;
    });

    function select(value) {
        selected = value;
        for (const card of cards) {
            const on = card.dataset.value === value;
            card.classList.toggle('is-selected', on);
            card.setAttribute('aria-checked', String(on));
        }
    }
    select(selected);

    function close() {
        overlay.remove();
        document.removeEventListener('keydown', onKey, true);
    }
    function onKey(event) {
        if (event.key === 'Escape') {
            event.stopPropagation();
            chrome.storage.local.set({ [PICKED_KEY]: true });
            close();
        }
    }
    document.addEventListener('keydown', onKey, true);

    overlay.addEventListener('click', (event) => {
        if (event.target === overlay) {
            chrome.storage.local.set({ [PICKED_KEY]: true });
            close();
        }
    });
    overlay.querySelector('.roflux-look-later').addEventListener('click', () => {
        chrome.storage.local.set({ [PICKED_KEY]: true });
        close();
    });
    const confirm = overlay.querySelector('.roflux-look-confirm');
    confirm.addEventListener('click', async () => {
        confirm.disabled = true;
        try {
            await saveChoice(selected);
            close();
        } catch (error) {
            console.error('RoFlux: Failed to save the look.', error);
            confirm.disabled = false;
        }
    });

    document.body.append(overlay);
    cards.find((card) => card.dataset.value === selected)?.focus();
}

async function maybeShowPicker() {
    if (!SUPPORTED_HOSTS.has(location.hostname)) return;
    const path = location.pathname.toLowerCase();
    if (NO_PICKER_PATHS.some((p) => path.startsWith(p))) return;
    const { [PICKED_KEY]: picked } = await chrome.storage.local.get(PICKED_KEY);
    if (picked) return;
    // Only for people who are signed in (the sidebar shows up for them).
    let shown = false;
    let request = null;
    request = observeElement(
        '.left-nav',
        () => {
            if (shown) return;
            shown = true;
            setTimeout(() => {
                request?.disconnect();
                openLookPicker();
            }, 600);
        },
        { multiple: false },
    );
}

export async function init() {
    if (initialized) return;
    initialized = true;

    document.addEventListener('roflux:openLookPicker', () => openLookPicker());

    applyLook(await settings[LOOK_SETTING]);
    observeElement('.left-nav nav > ul > li > a', () => {
        if (document.documentElement.dataset.rofluxLook) markActiveLink();
    }, { multiple: true });

    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'local' && changes[LOOK_SETTING])
            applyLook(changes[LOOK_SETTING].newValue);
    });

    maybeShowPicker().catch(() => {});
}
