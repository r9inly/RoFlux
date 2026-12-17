// Public data: config documents, lookups and small game-related features.
import * as countryCoder from '@rapideditor/country-coder';
import { ok, fail, now, readJson, positiveInt, getConfig, rateLimit, dayKey, iso } from './util.js';

// GET /borders/config.json, /berts/config.json, /RoFlux/Settings/config.json
export async function configDocument(env, name, fallback) {
    return Response.json(await getConfig(env, name, fallback));
}

// GET /api/status-page/roflux  — incidents an admin has posted.
export async function statusPage(env) {
    const page = await getConfig(env, 'status_page', { incidents: [] });
    return Response.json({ incidents: Array.isArray(page?.incidents) ? page.incidents : [] });
}

// GET /static/json/changelogs.json  — built from the repo's GitHub releases.
export async function changelogs(env) {
    const repo = env.GITHUB_REPO || 'r9inly/RoFlux';
    const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=30`, {
        headers: { 'User-Agent': 'roflux-api', Accept: 'application/vnd.github+json' },
    }).catch(() => null);
    const releases = res?.ok ? await res.json() : [];
    return Response.json({
        releases: releases
            .filter((r) => !r.draft)
            .map((r) => ({
                name: r.name || r.tag_name,
                tag_name: r.tag_name,
                version: String(r.tag_name || '').replace(/^v/, ''),
                published_date: r.published_at,
                chrome_release_date: r.published_at,
                body: r.body || '',
            })),
    });
}

// GET /v1/currency/rates  — { usd: { eur: 0.92, ... } }
export async function currencyRates() {
    const sources = [
        'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json',
        'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json',
    ];
    for (const url of sources) {
        const res = await fetch(url).catch(() => null);
        if (res?.ok) {
            const data = await res.json();
            if (data?.usd) return Response.json({ date: data.date, usd: data.usd });
        }
    }
    return fail('Currency rates are unavailable right now.', 502);
}

// GET /v1/rolimons/limiteds  — Rolimons item values in the shape the extension uses.
export async function rolimonsItems() {
    const res = await fetch('https://api.rolimons.com/items/v2/itemdetails', {
        headers: { 'User-Agent': 'roflux-api' },
    }).catch(() => null);
    if (!res?.ok) return fail('Item values are unavailable right now.', 502);
    const data = await res.json();
    const items = {};
    for (const [id, d] of Object.entries(data.items || {})) {
        if (!Array.isArray(d)) continue;
        const [name, acronym, rap, value, defaultValue, demand, trend, projected, hyped, rare] = d;
        items[id] = {
            name,
            acronym: acronym || '',
            rap: rap > 0 ? rap : 0,
            value: value > 0 ? value : null,
            default_price: defaultValue > 0 ? defaultValue : rap > 0 ? rap : 0,
            demand,
            trend,
            is_projected: projected === 1,
            is_hyped: hyped === 1,
            is_rare: rare === 1,
        };
    }
    return Response.json({ status: 'success', items });
}

// GET /geolocation/:lat.json  — for each whole longitude on that latitude,
// the country and continent at the middle of the 1°×1° cell.
function continentOf(point) {
    const groups = countryCoder.featuresContaining(point);
    const names = groups.map((f) => f.properties.nameEn);
    if (names.includes('North America') || names.includes('Central America') || names.includes('Caribbean')) return 'North America';
    if (names.includes('South America')) return 'South America';
    const region = groups.find((f) => f.properties.level === 'region');
    return region ? region.properties.nameEn : 'Unknown';
}

export function geolocationRow(lat) {
    const out = {};
    for (let lon = -180; lon < 180; lon++) {
        const point = [lon + 0.5, lat + 0.5];
        const code = countryCoder.iso1A2Code(point);
        if (!code) continue;
        const feature = countryCoder.feature(point, { level: 'country' }) || countryCoder.feature(point);
        out[lon] = {
            country: feature?.properties?.nameEn || code,
            code,
            continent: continentOf(point),
        };
    }
    return Response.json(out);
}

// GET /v1/games/underrated  — a list an admin curates.
export async function underratedGames(env) {
    const games = await getConfig(env, 'underrated_games', []);
    return ok({
        games: (Array.isArray(games) ? games : [])
            .map((g) => (typeof g === 'object' ? g : { universe_id: Number(g) }))
            .filter((g) => positiveInt(g.universe_id ?? g.universeId)),
    });
}

// GET /v1/games/:placeId/ai/disclosure
export async function getAiDisclosure(env, placeId) {
    const row = await env.DB.prepare('SELECT * FROM ai_disclosures WHERE place_id = ?1')
        .bind(placeId)
        .first();
    return ok({
        ai_disclosure: row?.ai_disclosure === 1,
        moderator_message: row ? { location: row.location || '', reasoning: row.reasoning || '' } : {},
    });
}

// POST /v1/games/:placeId/ai/disclosure  — a user flags a game as using AI.
export async function reportAiDisclosure(request, env, user, placeId) {
    await rateLimit(env, `ai:${user.userId}`, 20, 3600);
    await readJson(request);
    const added = await env.DB.prepare(
        'INSERT OR IGNORE INTO ai_reports (place_id, user_id, created_at) VALUES (?1, ?2, ?3)',
    )
        .bind(placeId, user.userId, now())
        .run();
    if (!added.meta.changes) return fail('You have already reported this experience.', 409);
    return ok({ message: 'Thanks! A moderator will review this experience.' });
}

// GET /v1/games/:placeId/moderation  — set by an admin when a game is taken down.
export async function gameModeration(env, placeId) {
    const info = await getConfig(env, `game_moderation:${placeId}`, null);
    return Response.json({
        is_moderated: !!info?.moderated_at,
        moderated_at: info?.moderated_at || null,
    });
}

// POST /v1/channels/enrollments  — anonymous counts of Roblox client channels.
export async function channelEnrollments(request, env) {
    const body = await readJson(request);
    const list = Array.isArray(body) ? body : Array.isArray(body.assignments) ? body.assignments : [];
    const day = dayKey();
    const statements = list.slice(0, 10).flatMap((a) => {
        const binary = String(a?.binaryType || a?.binary_type || '').slice(0, 40);
        const channel = String(a?.channelName || a?.channel_name || a?.channel || '').slice(0, 64);
        if (!binary || !channel) return [];
        return [
            env.DB.prepare(
                `INSERT INTO channel_enrollments (day, binary_type, channel_name, count) VALUES (?1, ?2, ?3, 1)
                 ON CONFLICT(day, binary_type, channel_name) DO UPDATE SET count = count + 1`,
            ).bind(day, binary, channel),
        ];
    });
    if (statements.length) await env.DB.batch(statements);
    return ok({});
}

// Unused features that the extension may still ask about.
export const emptyDonators = () => ok({ donators: [] });
export const emptySponsors = () => ok({ sponsors: [] });

export { iso };
