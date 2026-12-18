// Profile history chips under the @username: when the account was made
// (and how old it is), plus any past usernames.
import { getUserIdFromUrl } from '../../../core/idExtractor.js';
import { callRobloxApiJson } from '../../../core/api.js';
import { observeElement } from '../../../core/observer.js';
import { settings } from '../../../core/settings/getSettings.js';

const USERNAME_SELECTOR = '.user-profile-header-info .stylistic-alts-username';
const MAX_PAGES = 5;

const cache = new Map();

async function getHistory(userId) {
    if (cache.has(userId)) return cache.get(userId);
    const request = (async () => {
        const user = await callRobloxApiJson({
            subdomain: 'users',
            endpoint: `/v1/users/${userId}`,
        }).catch(() => null);
        const names = [];
        let cursor = '';
        for (let page = 0; page < MAX_PAGES; page += 1) {
            const data = await callRobloxApiJson({
                subdomain: 'users',
                endpoint: `/v1/users/${userId}/username-history?limit=100&sortOrder=Desc${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
            }).catch(() => null);
            for (const entry of data?.data || []) {
                if (entry?.name && entry.name !== user?.name)
                    names.push(entry.name);
            }
            cursor = data?.nextPageCursor;
            if (!cursor) break;
        }
        return { created: user?.created || null, names: [...new Set(names)] };
    })();
    cache.set(userId, request);
    return request;
}

function chip(text, title) {
    const node = document.createElement('span');
    node.className = 'roflux-history-chip';
    node.textContent = text;
    if (title) node.title = title;
    return node;
}

async function render(usernameElement) {
    const column =
        usernameElement.closest('.flex-col') ||
        usernameElement.parentElement?.parentElement;
    if (!column || column.querySelector(':scope > .roflux-history-row')) return;
    const userId = getUserIdFromUrl();
    if (!userId) return;

    const row = document.createElement('div');
    row.className = 'roflux-history-row';
    column.appendChild(row);

    const { created, names } = await getHistory(String(userId));
    if (!row.isConnected) return;

    const date = created ? new Date(created) : null;
    if (date && !Number.isNaN(date.getTime())) {
        const days = Math.floor((Date.now() - date.getTime()) / 86400000);
        const years = days / 365.25;
        row.appendChild(
            chip(
                `Joined ${date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}, ${days.toLocaleString()} days ago`,
                years >= 1
                    ? `About ${Math.floor(years)} year${Math.floor(years) === 1 ? '' : 's'} old`
                    : 'Less than a year old',
            ),
        );
    }

    if (names.length) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'roflux-history-chip roflux-history-names';
        button.setAttribute('aria-expanded', 'false');
        button.textContent = `Past names: ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}`;

        const list = document.createElement('div');
        list.className = 'roflux-history-list';
        list.hidden = true;
        const heading = document.createElement('strong');
        heading.textContent = `${names.length} past username${names.length === 1 ? '' : 's'}, newest first`;
        list.appendChild(heading);
        for (const name of names) {
            const item = document.createElement('span');
            item.textContent = `@${name}`;
            list.appendChild(item);
        }
        button.addEventListener('click', () => {
            list.hidden = !list.hidden;
            button.setAttribute('aria-expanded', String(!list.hidden));
        });
        row.append(button, list);
    }

    if (!row.childElementCount) row.remove();
}

export async function init() {
    if ((await settings.profileHistoryEnabled) === false) return;
    observeElement(USERNAME_SELECTOR, (el) => {
        render(el).catch((error) =>
            console.warn('RoFlux: Profile history failed', error),
        );
    });
}

export default init;
