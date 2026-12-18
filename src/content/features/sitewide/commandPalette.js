// Quick actions palette: press Ctrl+K (or the shortcut picked in settings) on
// any Roblox page to jump to a page, find a person, search experiences or the
// Marketplace, or find and switch RoFlux settings without leaving the page.
import { settings } from '../../core/settings/getSettings.js';
import { SETTINGS_CONFIG } from '../../core/settings/settingConfig.js';
import { handleSaveSettings } from '../../core/settings/handlesettings.js';
import {
    prepareQuery,
    scoreSetting,
} from '../../core/settings/searchSettings.js';
import { callRobloxApiJson } from '../../core/api.js';

const MAX_SETTINGS = 6;
let palette = null;
let lookupTimer = null;
let lookupToken = 0;

function getMyUserId() {
    return (
        document.querySelector('meta[name="user-data"]')?.dataset.userid || null
    );
}

function getPages() {
    const me = getMyUserId();
    const pages = [
        ['Home', '/home', 'start feed'],
        ['Discover', '/charts', 'charts games experiences popular'],
        ['Marketplace', '/catalog', 'catalog avatar shop items'],
        ['Avatar editor', '/my/avatar', 'outfit character customize'],
        ['Friends', '/users/friends', 'connections followers'],
        ['Messages', '/my/messages', 'inbox'],
        ['Trades', '/trades', 'trading offers'],
        ['Transactions', '/transactions', 'spending purchases sales robux'],
        ['Communities', '/communities', 'groups'],
        ['Buy Robux', '/upgrades/robux', 'currency money'],
        ['Roblox settings', '/my/account', 'account privacy security'],
        [
            'RoFlux settings',
            '/my/account?roflux=search#!/search',
            'extension options roflux',
        ],
        [
            'Creator Hub',
            'https://create.roblox.com/dashboard/creations',
            'studio develop create',
        ],
    ];
    if (me) {
        pages.splice(1, 0, [
            'Your profile',
            `/users/${me}/profile`,
            'me account',
        ]);
        pages.splice(5, 0, [
            'Your inventory',
            `/users/${me}/inventory`,
            'items owned',
        ]);
    }
    return pages.map(([title, url, keywords]) => ({ title, url, keywords }));
}

function matchesText(text, words) {
    const lower = text.toLowerCase();
    return words.every((word) => lower.includes(word));
}

function collectSettings() {
    const list = [];
    for (const [categoryKey, category] of Object.entries(SETTINGS_CONFIG)) {
        for (const [name, def] of Object.entries(category.settings || {})) {
            if (!def || def.hidden || !def.label) continue;
            list.push({ name, def, category: category.title || categoryKey });
        }
    }
    return list;
}

let settingsList = null;
function findSettings(text) {
    settingsList ||= collectSettings();
    const query = prepareQuery(text);
    if (!query.words.length) return [];
    return settingsList
        .map((entry) => ({
            ...entry,
            score: scoreSetting(entry.name, entry.def, query, true),
        }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score)
        .filter((entry, _, all) => entry.score >= all[0].score * 0.4)
        .slice(0, MAX_SETTINGS);
}

function plain(text) {
    return String(text || '')
        .replace(/<[^>]+>/g, '')
        .replace(/\*\*/g, '')
        .replace(/\{\{.*?\}\}/g, '')
        .trim();
}

function settingsLink(name) {
    return `/my/account?roflux=search&q=${encodeURIComponent(name)}#!/search`;
}

function buildPalette() {
    const overlay = document.createElement('div');
    overlay.className = 'roflux-palette-overlay';
    overlay.hidden = true;

    const box = document.createElement('div');
    box.className = 'roflux-palette';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'RoFlux quick actions');

    const input = document.createElement('input');
    input.className = 'roflux-palette-input';
    input.type = 'text';
    input.placeholder = 'Go to a page, find a player, or search settings';
    input.setAttribute('aria-label', 'Quick actions search');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-controls', 'roflux-palette-list');
    input.autocomplete = 'off';
    input.spellcheck = false;

    const list = document.createElement('div');
    list.className = 'roflux-palette-list';
    list.id = 'roflux-palette-list';
    list.setAttribute('role', 'listbox');

    const footer = document.createElement('div');
    footer.className = 'roflux-palette-footer';
    footer.textContent =
        '↑ ↓ to move   Enter to open   Ctrl+Enter for a new tab   Esc to close';

    box.append(input, list, footer);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    overlay.addEventListener('mousedown', (event) => {
        if (event.target === overlay) closePalette();
    });
    input.addEventListener('input', () => renderResults(input.value));
    input.addEventListener('keydown', onKeyDown);

    palette = { overlay, input, list, items: [], active: 0, people: [] };
    return palette;
}

function addSection(title) {
    const heading = document.createElement('div');
    heading.className = 'roflux-palette-section';
    heading.textContent = title;
    palette.list.appendChild(heading);
}

function addItem({ title, detail, badge, run, href }) {
    const row = document.createElement('div');
    row.className = 'roflux-palette-item';
    row.setAttribute('role', 'option');
    row.id = `roflux-palette-option-${palette.items.length}`;

    const text = document.createElement('div');
    text.className = 'roflux-palette-text';
    const strong = document.createElement('span');
    strong.className = 'roflux-palette-title';
    strong.textContent = title;
    text.appendChild(strong);
    if (detail) {
        const small = document.createElement('span');
        small.className = 'roflux-palette-detail';
        small.textContent = detail;
        text.appendChild(small);
    }
    row.appendChild(text);

    if (badge) {
        const tag = document.createElement('span');
        tag.className = `roflux-palette-badge ${badge.className || ''}`;
        tag.textContent = badge.text;
        row.appendChild(tag);
    }

    const index = palette.items.length;
    const item = {
        row,
        run: run || ((newTab) => openUrl(href, newTab)),
    };
    palette.items.push(item);
    row.addEventListener('mousemove', () => setActive(index));
    row.addEventListener('click', (event) =>
        item.run(event.ctrlKey || event.metaKey),
    );
    palette.list.appendChild(row);
}

function openUrl(url, newTab) {
    closePalette();
    if (newTab) window.open(url, '_blank', 'noopener');
    else window.location.href = url;
}

function setActive(index) {
    if (!palette.items.length) return;
    palette.active = (index + palette.items.length) % palette.items.length;
    palette.items.forEach((item, i) =>
        item.row.setAttribute('aria-selected', String(i === palette.active)),
    );
    const row = palette.items[palette.active].row;
    palette.input.setAttribute('aria-activedescendant', row.id);
    row.scrollIntoView({ block: 'nearest' });
}

function addSearchLinks(text) {
    addSection('Search Roblox');
    addItem({
        title: `Players named "${text}"`,
        href: `/search/users?keyword=${encodeURIComponent(text)}`,
    });
    addItem({
        title: `Experiences for "${text}"`,
        href: `/discover/?Keyword=${encodeURIComponent(text)}`,
    });
    addItem({
        title: `Marketplace items for "${text}"`,
        href: `/catalog?Keyword=${encodeURIComponent(text)}`,
    });
}

async function renderResults(raw) {
    const text = raw.trim();
    palette.list.replaceChildren();
    palette.items = [];
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);

    const pages = getPages().filter(
        (page) =>
            !words.length ||
            matchesText(`${page.title} ${page.keywords}`, words),
    );
    if (pages.length) {
        addSection('Go to');
        pages
            .slice(0, text ? 5 : 20)
            .forEach((page) => addItem({ title: page.title, href: page.url }));
    }

    if (text) {
        if (palette.people.length && palette.peopleFor === text) {
            addSection('People');
            for (const person of palette.people) {
                addItem({
                    title: person.displayName,
                    detail: `@${person.name}`,
                    href: `/users/${person.id}/profile`,
                });
            }
        }

        const found = findSettings(text);
        const strong = found.length && found[0].score >= 25;
        if (!strong) addSearchLinks(text);
        if (found.length) {
            addSection('RoFlux settings');
            const current = await Promise.all(
                found.map((entry) => settings[entry.name]),
            );
            if (palette.input.value.trim() !== text) return;
            found.forEach((entry, i) => {
                const canToggle =
                    entry.def.type === 'checkbox' &&
                    !entry.def.requiredPermissions &&
                    !entry.def.locked;
                const on = current[i] === true;
                const detail = `${entry.category}: ${plain(entry.def.description?.[0] || entry.def.description)}`;
                if (canToggle) {
                    addItem({
                        title: entry.def.label,
                        detail,
                        badge: {
                            text: on ? 'On' : 'Off',
                            className: on ? 'is-on' : '',
                        },
                        run: async (newTab) => {
                            if (newTab)
                                return openUrl(settingsLink(entry.name), true);
                            await handleSaveSettings(entry.name, !on);
                            document.dispatchEvent(
                                new CustomEvent('roflux:settingSaved', {
                                    detail: { name: entry.name, value: !on },
                                }),
                            );
                            showToast(
                                `${entry.def.label} turned ${on ? 'off' : 'on'}. Reload the page to see it.`,
                            );
                            renderResults(palette.input.value);
                        },
                    });
                } else {
                    addItem({
                        title: entry.def.label,
                        detail,
                        badge: { text: 'Open' },
                        href: settingsLink(entry.name),
                    });
                }
            });
        }
        if (strong) addSearchLinks(text);
    }

    if (!palette.items.length) {
        const empty = document.createElement('div');
        empty.className = 'roflux-palette-empty';
        empty.textContent =
            'Nothing matches. Try a page name, a username or a setting.';
        palette.list.appendChild(empty);
    }
    setActive(0);
    scheduleLookup(text);
}

// Looks up an exact username so the profile shows up as the first person.
function scheduleLookup(text) {
    clearTimeout(lookupTimer);
    if (!/^[A-Za-z0-9_]{3,20}$/.test(text) || palette.peopleFor === text)
        return;
    const token = ++lookupToken;
    lookupTimer = setTimeout(async () => {
        const data = await callRobloxApiJson({
            subdomain: 'users',
            endpoint: '/v1/usernames/users',
            method: 'POST',
            body: { usernames: [text], excludeBannedUsers: false },
        }).catch(() => null);
        if (token !== lookupToken || !palette || palette.overlay.hidden) return;
        palette.people = data?.data || [];
        palette.peopleFor = text;
        if (palette.people.length && palette.input.value.trim() === text)
            renderResults(text);
    }, 300);
}

let toastTimer = null;
function showToast(message) {
    let toast = document.querySelector('.roflux-palette-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'roflux-palette-toast';
        toast.setAttribute('role', 'status');
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), 3500);
}

function onKeyDown(event) {
    if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActive(palette.active + 1);
    } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActive(palette.active - 1);
    } else if (event.key === 'Enter') {
        event.preventDefault();
        palette.items[palette.active]?.run(event.ctrlKey || event.metaKey);
    } else if (event.key === 'Escape') {
        event.preventDefault();
        closePalette();
    }
}

function openPalette() {
    const current = palette || buildPalette();
    current.overlay.hidden = false;
    current.input.value = '';
    current.people = [];
    current.peopleFor = null;
    renderResults('');
    requestAnimationFrame(() => current.input.focus());
}

function closePalette() {
    if (palette) palette.overlay.hidden = true;
}

function isTyping(target) {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
            /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
    );
}

function matchesShortcut(event, shortcut) {
    const key = event.key.toLowerCase();
    const mod = event.ctrlKey || event.metaKey;
    switch (shortcut) {
        case 'ctrlShiftK':
            return mod && event.shiftKey && key === 'k';
        case 'slash':
            return (
                !mod && !event.altKey && key === '/' && !isTyping(event.target)
            );
        default:
            return mod && !event.shiftKey && !event.altKey && key === 'k';
    }
}

export async function init() {
    if (!(await settings.commandPaletteEnabled)) return;
    const shortcut = (await settings.commandPaletteShortcut) || 'ctrlK';

    document.addEventListener(
        'keydown',
        (event) => {
            if (!matchesShortcut(event, shortcut)) return;
            event.preventDefault();
            event.stopPropagation();
            if (palette && !palette.overlay.hidden) closePalette();
            else openPalette();
        },
        true,
    );
}
