// Live stats card on experience pages: players now (refreshed every minute),
// like ratio, favorites, visits per day, last updated, and a player graph
// built from readings RoFlux saves each time you open the experience.
import { callRobloxApiJson } from '../../core/api.js';
import { observeElement } from '../../core/observer.js';
import { settings } from '../../core/settings/getSettings.js';

const SAMPLE_KEY = (universeId) => `roflux_game_samples_${universeId}`;
const SAMPLE_GAP_MS = 5 * 60 * 1000; // stored at most every 5 minutes
const KEEP_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_SAMPLES = 500;
const REFRESH_MS = 60 * 1000;

const compact = new Intl.NumberFormat(undefined, {
    notation: 'compact',
    maximumFractionDigits: 1,
});
const whole = new Intl.NumberFormat();

function timeAgo(date) {
    const seconds = Math.max(0, (Date.now() - date.getTime()) / 1000);
    const steps = [
        [60, 'second'],
        [60, 'minute'],
        [24, 'hour'],
        [30, 'day'],
        [12, 'month'],
        [Infinity, 'year'],
    ];
    let value = seconds;
    for (const [size, unit] of steps) {
        if (value < size) {
            const n = Math.max(1, Math.floor(value));
            return unit === 'second'
                ? 'just now'
                : `${n} ${unit}${n === 1 ? '' : 's'} ago`;
        }
        value /= size;
    }
    return '';
}

function formatSpan(ms) {
    const hours = ms / 3600000;
    if (hours < 1) return `${Math.max(1, Math.round(ms / 60000))} min`;
    if (hours < 48) return `${Math.round(hours)} h`;
    return `${Math.round(hours / 24)} days`;
}

async function loadSamples(universeId) {
    const key = SAMPLE_KEY(universeId);
    const data = await chrome.storage.local.get(key).catch(() => ({}));
    const list = Array.isArray(data?.[key]) ? data[key] : [];
    return list.filter(
        (s) =>
            Array.isArray(s) &&
            s.length >= 2 &&
            Number.isFinite(s[0]) &&
            Date.now() - s[0] < KEEP_MS,
    );
}

async function saveSample(universeId, samples, sample) {
    const last = samples[samples.length - 1];
    if (last && sample[0] - last[0] < SAMPLE_GAP_MS) return samples;
    const next = [...samples, sample].slice(-MAX_SAMPLES);
    await chrome.storage.local
        .set({ [SAMPLE_KEY(universeId)]: next })
        .catch(() => {});
    return next;
}

async function fetchStats(universeId) {
    const [details, votes] = await Promise.all([
        callRobloxApiJson({
            subdomain: 'games',
            endpoint: `/v1/games?universeIds=${universeId}`,
            noCache: true,
        }).catch(() => null),
        callRobloxApiJson({
            subdomain: 'games',
            endpoint: `/v1/games/votes?universeIds=${universeId}`,
        }).catch(() => null),
    ]);
    return {
        details: details?.data?.[0] || null,
        votes: votes?.data?.[0] || null,
    };
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function tile(label, value, hint) {
    const box = el('div', 'roflux-gls-tile');
    box.append(el('span', 'roflux-gls-label', label));
    const valueEl = el('span', 'roflux-gls-value', value);
    box.append(valueEl);
    const hintEl = el('span', 'roflux-gls-hint', hint || '');
    box.append(hintEl);
    return { box, valueEl, hintEl };
}

// Simple area chart of the playing count.
function sparkline(points) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 300 64');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.classList.add('roflux-gls-chart');
    if (points.length < 2) return svg;
    const t0 = points[0][0];
    const t1 = points[points.length - 1][0];
    const values = points.map((p) => p[1]);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const span = Math.max(1, max - min);
    const xy = points.map(([t, v]) => [
        ((t - t0) / Math.max(1, t1 - t0)) * 300,
        60 - ((v - min) / span) * 52,
    ]);
    const line = xy
        .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`)
        .join(' ');
    const area = document.createElementNS(NS, 'path');
    area.setAttribute('d', `${line} L300,64 L0,64 Z`);
    area.setAttribute('class', 'roflux-gls-area');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', line);
    path.setAttribute('class', 'roflux-gls-line');
    svg.append(area, path);
    return svg;
}

async function mount(container) {
    if (container.parentElement?.querySelector('.roflux-gls')) return;
    const meta = document.getElementById('game-detail-meta-data');
    const universeId = Number(meta?.dataset?.universeId);
    if (!Number.isSafeInteger(universeId) || universeId <= 0) return;

    const card = el('section', 'roflux-gls');
    card.setAttribute('aria-label', 'Live stats');
    const head = el('div', 'roflux-gls-head');
    const title = el('h3', 'roflux-gls-title');
    title.append(
        el('span', 'roflux-gls-dot'),
        document.createTextNode('Live stats'),
    );
    const updated = el('span', 'roflux-gls-updated', 'Loading…');
    head.append(title, updated);

    const playing = tile('Players now', '…');
    const likes = tile('Like ratio', '…');
    const likeBar = el('div', 'roflux-gls-bar');
    const likeFill = el('span');
    likeBar.append(likeFill);
    likes.box.insertBefore(likeBar, likes.hintEl);
    const favorites = tile('Favorites', '…');
    const perDay = tile('Visits per day', '…');
    const lastUpdate = tile('Last updated', '…');

    const grid = el('div', 'roflux-gls-grid');
    grid.append(
        playing.box,
        likes.box,
        favorites.box,
        perDay.box,
        lastUpdate.box,
    );

    const chartWrap = el('div', 'roflux-gls-chart-wrap');
    const chartCaption = el('p', 'roflux-gls-caption');
    chartWrap.append(chartCaption);

    card.append(head, grid, chartWrap);
    container.insertAdjacentElement('afterend', card);

    let samples = await loadSamples(universeId);
    const live = []; // readings from this visit, not all stored

    const render = async () => {
        const { details, votes } = await fetchStats(universeId);
        if (!details) {
            updated.textContent = "Couldn't load stats right now.";
            return;
        }
        const now = Date.now();
        const sample = [
            now,
            Number(details.playing) || 0,
            Number(details.visits) || 0,
        ];
        live.push(sample);
        samples = await saveSample(universeId, samples, sample);

        // Players now + change over the last hour
        playing.valueEl.textContent = whole.format(sample[1]);
        const hourAgo = [...samples, ...live]
            .filter((s) => now - s[0] >= 50 * 60000 && now - s[0] <= 90 * 60000)
            .pop();
        if (hourAgo) {
            const diff = sample[1] - hourAgo[1];
            const pct = hourAgo[1] ? Math.round((diff / hourAgo[1]) * 100) : 0;
            playing.hintEl.textContent = `${diff >= 0 ? '+' : '−'}${whole.format(Math.abs(diff))} (${pct >= 0 ? '+' : ''}${pct}%) in the last hour`;
            playing.hintEl.dataset.trend =
                diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
        } else {
            playing.hintEl.textContent = `of ${whole.format(details.maxPlayers || 0)} max per server`;
        }

        // Like ratio
        const up = Number(votes?.upVotes) || 0;
        const down = Number(votes?.downVotes) || 0;
        if (up + down > 0) {
            const ratio = (up / (up + down)) * 100;
            likes.valueEl.textContent = `${ratio.toFixed(ratio >= 99.95 ? 0 : 1)}%`;
            likeFill.style.width = `${ratio}%`;
            likes.hintEl.textContent = `${compact.format(up)} likes, ${compact.format(down)} dislikes`;
        } else {
            likes.valueEl.textContent = 'No votes';
            likes.hintEl.textContent = '';
        }

        favorites.valueEl.textContent = compact.format(
            Number(details.favoritedCount) || 0,
        );
        favorites.hintEl.textContent = whole.format(
            Number(details.favoritedCount) || 0,
        );

        // Visits per day: recent rate if RoFlux has readings 12h+ apart,
        // otherwise the average since the experience was created.
        const oldest = samples.find((s) => s[2] > 0);
        if (
            oldest &&
            now - oldest[0] >= 12 * 3600000 &&
            sample[2] >= oldest[2]
        ) {
            const days = (now - oldest[0]) / 86400000;
            perDay.valueEl.textContent = compact.format(
                (sample[2] - oldest[2]) / days,
            );
            perDay.hintEl.textContent = `over the last ${formatSpan(now - oldest[0])}`;
        } else {
            const created = new Date(details.created);
            const days = Math.max(1, (now - created.getTime()) / 86400000);
            perDay.valueEl.textContent = compact.format(
                (Number(details.visits) || 0) / days,
            );
            perDay.hintEl.textContent = 'average since launch';
        }

        const updatedDate = new Date(details.updated);
        if (!Number.isNaN(updatedDate.getTime())) {
            lastUpdate.valueEl.textContent = timeAgo(updatedDate);
            lastUpdate.hintEl.textContent = updatedDate.toLocaleDateString(
                undefined,
                {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                },
            );
        }

        // Player graph
        const points = [...samples, ...live]
            .sort((a, b) => a[0] - b[0])
            .filter((s, i, list) => i === 0 || s[0] - list[i - 1][0] > 30000);
        chartWrap.querySelector('svg')?.remove();
        if (points.length >= 2) {
            chartWrap.insertBefore(sparkline(points), chartCaption);
            const peak = Math.max(...points.map((p) => p[1]));
            chartCaption.textContent = `Players over the last ${formatSpan(points[points.length - 1][0] - points[0][0])}, peak ${whole.format(peak)}. RoFlux records this while you visit the page.`;
        } else {
            chartCaption.textContent =
                'The player graph fills in as RoFlux takes readings. Keep this page open or come back later.';
        }

        updated.textContent = `Updated ${new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
    };

    await render();
    const timer = window.setInterval(() => {
        if (!document.body.contains(card)) {
            window.clearInterval(timer);
            return;
        }
        if (document.visibilityState === 'visible') render().catch(() => {});
    }, REFRESH_MS);
}

export async function init() {
    if ((await settings.gameLiveStatsEnabled) === false) return;
    observeElement(
        '.game-description-container .game-stat-container',
        (container) => {
            mount(container).catch((error) =>
                console.warn('RoFlux: Live stats failed', error),
            );
        },
    );
}

export default init;
