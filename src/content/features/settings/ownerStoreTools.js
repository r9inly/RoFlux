// Owner-only panel at the top of the RoFlux Store: adds the cosmetic drops in
// core/configs/cosmeticDrops.js to the store catalog using your RoFlux sign-in
// (the API gives the creator account admin rights), so no admin key is needed.
import { callRobloxApi, callRobloxApiJson } from '../../core/api.js';
import { getAuthenticatedUserId } from '../../core/user.js';
import { CREATOR_USER_ID } from '../../core/configs/userIds.js';
import {
    DROP_BORDER_CATEGORIES,
    DROP_FRAMES,
} from '../../core/configs/cosmeticDrops.js';

function mergeByValue(existing, additions) {
    const out = [...existing];
    for (const item of additions) {
        const index = out.findIndex((entry) => entry?.value === item.value);
        if (index === -1) out.push(item);
        else out[index] = item;
    }
    return out;
}

async function readCatalog(endpoint) {
    const data = await callRobloxApiJson({
        subdomain: 'www',
        endpoint,
        isRofluxApi: true,
        noCache: true,
    }).catch(() => null);
    return data;
}

async function saveCatalog(name, value) {
    const response = await callRobloxApi({
        subdomain: 'apis',
        endpoint: `/v1/admin/config/${name}`,
        method: 'PUT',
        isRofluxApi: true,
        body: { value },
    });
    if (!response.ok) {
        const error = new Error(`HTTP ${response.status}`);
        error.status = response.status;
        throw error;
    }
}

const BADGE_CHOICES = [
    ['donator_1', 'Donator tier 1 (any amount)'],
    ['donator_2', 'Donator tier 2 (200+ Robux)'],
    ['donator_3', 'Donator tier 3 (500+ Robux)'],
    ['legacy_donator', 'Legacy donator'],
];

async function findUser(name) {
    const data = await callRobloxApiJson({
        subdomain: 'users',
        endpoint: '/v1/usernames/users',
        method: 'POST',
        body: { usernames: [name], excludeBannedUsers: false },
    }).catch(() => null);
    return data?.data?.[0] || null;
}

function createBadgeTool() {
    const wrap = document.createElement('div');
    wrap.className = 'roflux-owner-badge-tool';
    const title = document.createElement('div');
    title.className = 'roflux-owner-store-title';
    title.textContent = 'Owner: give a badge';
    const help = document.createElement('div');
    help.className = 'roflux-owner-store-text';
    help.textContent =
        'Donator badges are not given automatically. Check the donation in your Roblox sales first, then give the badge that matches the amount.';

    const row = document.createElement('div');
    row.className = 'roflux-owner-badge-row';
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'Roblox username';
    input.className = 'roflux-owner-input';
    input.setAttribute('aria-label', 'Roblox username');
    const select = document.createElement('select');
    select.className = 'roflux-owner-input';
    select.setAttribute('aria-label', 'Badge');
    for (const [value, label] of BADGE_CHOICES) {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        select.appendChild(option);
    }
    const give = document.createElement('button');
    give.type = 'button';
    give.className = 'roflux-owner-store-button';
    give.textContent = 'Give badge';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'roflux-owner-store-button is-secondary';
    remove.textContent = 'Remove';
    row.append(input, select, give, remove);

    const status = document.createElement('div');
    status.className = 'roflux-owner-store-text';
    status.setAttribute('role', 'status');

    async function send(grant) {
        const name = input.value.trim();
        if (!name) {
            status.textContent = 'Type a username first.';
            input.focus();
            return;
        }
        give.disabled = remove.disabled = true;
        status.textContent = 'Looking up the account…';
        try {
            const user = await findUser(name);
            if (!user) {
                status.textContent = `No Roblox account is called "${name}".`;
                return;
            }
            const label = select.selectedOptions[0].textContent;
            const response = await callRobloxApi({
                subdomain: 'apis',
                endpoint: '/v1/admin/badges',
                method: 'POST',
                isRofluxApi: true,
                body: { user_id: user.id, badge: select.value, grant },
            });
            if (response.status === 401 || response.status === 403) {
                status.textContent =
                    'The API did not accept your sign-in. Sign in to RoFlux with your coldwinterblade account, then try again.';
            } else if (!response.ok) {
                status.textContent = `Could not save (HTTP ${response.status}). Try again in a moment.`;
            } else {
                status.textContent = grant
                    ? `Gave ${label} to @${user.name}. It shows on their profile the next time it loads.`
                    : `Removed ${label} from @${user.name}.`;
            }
        } finally {
            give.disabled = remove.disabled = false;
        }
    }
    give.addEventListener('click', () => send(true));
    remove.addEventListener('click', () => send(false));
    input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') send(true);
    });

    wrap.append(title, help, row, status);
    return wrap;
}

function countMissing(current, additions) {
    const have = new Set(current.map((entry) => entry?.value));
    return additions.filter((item) => !have.has(item.value)).length;
}

export async function renderOwnerStoreTools(contentContainer) {
    const userId = await getAuthenticatedUserId().catch(() => null);
    if (!userId || String(userId) !== String(CREATOR_USER_ID)) return;
    if (contentContainer.querySelector('.roflux-owner-store-tools')) return;

    const panel = document.createElement('div');
    panel.className = 'roflux-owner-store-tools';
    const title = document.createElement('div');
    title.className = 'roflux-owner-store-title';
    title.textContent = 'Owner: new cosmetics';
    const text = document.createElement('div');
    text.className = 'roflux-owner-store-text';
    text.textContent = 'Checking the store…';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'roflux-owner-store-button';
    button.textContent = 'Add to store';
    button.hidden = true;
    panel.append(title, text, button, createBadgeTool());

    const anchor = contentContainer.querySelector('#roflux-store-section-tabs');
    if (anchor) anchor.before(panel);
    else contentContainer.prepend(panel);

    async function check() {
        const borders = await readCatalog('/borders/config.json');
        const framesDoc = await readCatalog('/berts/config.json');
        const currentBorders = Array.isArray(borders) ? borders : [];
        const currentFrames = Array.isArray(framesDoc)
            ? framesDoc
            : framesDoc?.berts || framesDoc?.frames || [];
        const missingCategories = countMissing(
            currentBorders,
            DROP_BORDER_CATEGORIES,
        );
        const missingFrames = countMissing(currentFrames, DROP_FRAMES);
        return {
            currentBorders,
            currentFrames,
            missingCategories,
            missingFrames,
        };
    }

    async function refresh() {
        const state = await check();
        if (!state.missingCategories && !state.missingFrames) {
            text.textContent =
                'Every drop is in the store. Use Update to refresh names and descriptions.';
            button.textContent = 'Update store';
        } else {
            const parts = [];
            if (state.missingCategories)
                parts.push(
                    `${state.missingCategories} border ${state.missingCategories === 1 ? 'category' : 'categories'}`,
                );
            if (state.missingFrames)
                parts.push(
                    `${state.missingFrames} frame${state.missingFrames === 1 ? '' : 's'}`,
                );
            text.textContent = `Not in the store yet: ${parts.join(' and ')} (including the Cozy drop).`;
            button.textContent = 'Add to store';
        }
        button.hidden = false;
        return state;
    }

    button.addEventListener('click', async () => {
        button.disabled = true;
        text.textContent = 'Saving…';
        try {
            const state = await check();
            await saveCatalog(
                'borders',
                mergeByValue(state.currentBorders, DROP_BORDER_CATEGORIES),
            );
            await saveCatalog(
                'berts',
                mergeByValue(state.currentFrames, DROP_FRAMES),
            );
            text.textContent =
                'Saved. Reopen the Store tab to see the new cosmetics.';
            button.hidden = true;
        } catch (error) {
            text.textContent =
                error.status === 403 || error.status === 401
                    ? 'The API did not accept your sign-in. Sign in to RoFlux with your coldwinterblade account, then try again.'
                    : `Could not save (${error.message}). Try again in a moment.`;
        } finally {
            button.disabled = false;
        }
    });

    refresh().catch(() => {
        text.textContent = 'Could not reach the RoFlux API.';
    });
}
