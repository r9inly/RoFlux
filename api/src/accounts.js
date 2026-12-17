// Per-user settings, perks (badges), owned cosmetics and playtime.
import {
    ok,
    fail,
    now,
    dayKey,
    readJson,
    positiveInt,
    getConfig,
    rateLimit,
    HttpError,
} from './util.js';
import { getActiveModeration, containsFilteredText } from './moderation.js';

// Keys a user may set, with the longest value accepted for each.
const SETTING_LIMITS = {
    status: 120,
    environment: 4,
    gradient: 400,
    GradientName: 400,
    gradientName: 400,
    border: 400,
    berts: 400,
    pronouns: 40,
    user_tag: 40,
    fav_game: 20,
    fav_group: 20,
    fav_decal: 20,
    status_image: 20,
    theme: 2000,
    hide_views: 5,
    anonymous_leaderboard: 5,
    public_playtime: 5,
};
// Text other people can read, so it goes through the word filter and reports.
export const FILTERED_KEYS = ['status', 'pronouns', 'user_tag'];
// Settings other users may see on a profile.
const PUBLIC_KEYS = [
    'status',
    'environment',
    'gradient',
    'GradientName',
    'gradientName',
    'border',
    'berts',
    'pronouns',
    'user_tag',
    'fav_game',
    'fav_group',
    'fav_decal',
    'status_image',
    'theme',
    'hide_views',
];
const BADGE_KEYS = ['donator_1', 'donator_2', 'donator_3', 'legacy_donator'];

const perksForEveryone = (env) =>
    String(env.PERKS_FOR_EVERYONE ?? 'true').toLowerCase() === 'true';

// Default artwork for donator badges (served from the repo through jsDelivr).
const BADGE_ASSETS = 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/public/Assets/DonatorTiers';
const DEFAULT_BADGE_IMAGES = {
    donator_1: `${BADGE_ASSETS}/Bronze.png`,
    donator_2: `${BADGE_ASSETS}/Silver.png`,
    donator_3: `${BADGE_ASSETS}/Gold.png`,
    legacy_donator: `${BADGE_ASSETS}/Diamond.png`,
};

async function readSettings(env, userIds) {
    if (!userIds.length) return new Map();
    const placeholders = userIds.map((_, i) => `?${i + 1}`).join(',');
    const { results } = await env.DB.prepare(
        `SELECT user_id, key, value FROM user_settings WHERE user_id IN (${placeholders})`,
    )
        .bind(...userIds)
        .all();
    const map = new Map(userIds.map((id) => [id, {}]));
    for (const row of results) map.get(row.user_id)[row.key] = row.value;

    // Visible badges with their images, so other RoFlux users see them on profiles
    const { results: badgeRows } = await env.DB.prepare(
        `SELECT b.user_id, b.badge, i.image FROM user_badges b
         LEFT JOIN badge_images i ON i.badge = b.badge
         WHERE b.visible = 1 AND b.user_id IN (${placeholders})`,
    )
        .bind(...userIds)
        .all();
    for (const row of badgeRows) {
        const image = row.image || DEFAULT_BADGE_IMAGES[row.badge];
        if (!image) continue;
        const settings = map.get(row.user_id);
        settings.__badges = { ...(settings.__badges || {}), [row.badge]: image };
    }
    return map;
}

function publicView(settings) {
    const out = { environment: 1 };
    for (const key of PUBLIC_KEYS) {
        if (settings[key] !== undefined) out[key] = settings[key];
    }
    if (out.environment !== undefined) out.environment = Number(out.environment) || 1;
    if (out.hide_views !== undefined) out.hide_views = out.hide_views === 'true';
    if (settings.__badges) out.badges = settings.__badges;
    return out;
}

// GET /v1/auth/settings
export async function getOwnSettings(env, user) {
    const map = await readSettings(env, [user.userId]);
    const settings = map.get(user.userId);
    const { __badges, ...rest } = settings;
    const out = { ...rest, environment: Number(settings.environment) || 1 };
    if (__badges) out.badges = __badges;
    for (const key of ['hide_views', 'anonymous_leaderboard', 'public_playtime']) {
        if (out[key] !== undefined) out[key] = out[key] === 'true';
    }
    return ok({ settings: out });
}

// POST /v1/auth/settings  { key, value }
export async function setOwnSetting(request, env, user) {
    await rateLimit(env, `settings:${user.userId}`, 60, 60);
    const body = await readJson(request);
    const key = String(body.key || '');
    if (!(key in SETTING_LIMITS)) return fail(`Unknown setting '${key}'.`);

    let value = body.value;
    if (typeof value === 'boolean') value = String(value);
    value = String(value ?? '').trim();
    if (value.length > SETTING_LIMITS[key]) return fail('That value is too long.');

    const moderation = await getActiveModeration(env, user.userId);
    if (moderation) {
        const disabled = moderation.disabled_features || [];
        if (disabled.includes(key) || disabled.includes('all') || moderation.moderation_status >= 4) {
            throw new HttpError(
                403,
                'Your account has been temporarily limited for violating terms of service.',
            );
        }
    }
    if (FILTERED_KEYS.includes(key) && (await containsFilteredText(env, value))) {
        return fail("That text isn't allowed.", 400);
    }

    if (value === '' || value === 'none') {
        await env.DB.prepare('DELETE FROM user_settings WHERE user_id = ?1 AND key = ?2')
            .bind(user.userId, key)
            .run();
    } else {
        await env.DB.prepare(
            `INSERT INTO user_settings (user_id, key, value, updated_at) VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        )
            .bind(user.userId, key, value, now())
            .run();
    }
    const returned =
        value === 'true' ? true : value === 'false' ? false : value;
    return ok({ setting: { key, value: returned } });
}

// GET /v1/users/:id/settings
export async function getPublicSettings(env, userId) {
    const map = await readSettings(env, [userId]);
    return ok({ settings: publicView(map.get(userId)) });
}

// GET /v1/users/settings?user_ids=1,2,3
export async function getPublicSettingsBatch(url, env) {
    const ids = [
        ...new Set(
            String(url.searchParams.get('user_ids') || '')
                .split(',')
                .map((id) => positiveInt(id))
                .filter(Boolean),
        ),
    ].slice(0, 100);
    const map = await readSettings(env, ids);
    const settings = {};
    for (const [id, s] of map) settings[id] = publicView(s);
    return ok({ settings });
}

// GET /v1/auth/badges
export async function getBadges(env, user) {
    const { results } = await env.DB.prepare(
        'SELECT badge, visible FROM user_badges WHERE user_id = ?1',
    )
        .bind(user.userId)
        .all();
    const badges = {};
    if (perksForEveryone(env)) {
        // Everyone gets the perks; the badge itself stays hidden on their
        // profile unless an admin actually granted it.
        for (const key of BADGE_KEYS) {
            badges[key] = key !== 'legacy_donator';
            badges[`${key}_visible`] = false;
        }
    }
    for (const row of results) {
        badges[row.badge] = true;
        badges[`${row.badge}_visible`] = row.visible === 1;
    }
    return ok({ badges });
}

// POST /v1/auth/badges/visibility  { badge, visible }
export async function setBadgeVisibility(request, env, user) {
    const body = await readJson(request);
    const badge = String(body.badge || '');
    const res = await env.DB.prepare(
        'UPDATE user_badges SET visible = ?3 WHERE user_id = ?1 AND badge = ?2',
    )
        .bind(user.userId, badge, body.visible ? 1 : 0)
        .run();
    if (!res.meta.changes) return fail('You do not have that badge.', 404);
    return ok({ badge, visible: !!body.visible });
}

async function ownedItems(env, userId, kind) {
    const { results } = await env.DB.prepare(
        'SELECT value FROM owned_items WHERE user_id = ?1 AND kind = ?2',
    )
        .bind(userId, kind)
        .all();
    return results.map((r) => r.value);
}

function allBorderValues(config) {
    const values = [];
    for (const category of Array.isArray(config) ? config : []) {
        if (category?.value && category.value !== 'none') values.push(category.value);
        for (const variant of category?.variants || []) {
            if (variant?.value) values.push(variant.value);
            for (const anim of variant?.animated || []) if (anim?.value) values.push(anim.value);
        }
    }
    return values;
}

// GET /v1/auth/borders
export async function getOwnedBorders(env, user) {
    let owned = await ownedItems(env, user.userId, 'border');
    if (perksForEveryone(env)) {
        owned = [...new Set([...owned, ...allBorderValues(await getConfig(env, 'borders', []))])];
    }
    const gamepasses = await ownedItems(env, user.userId, 'gamepass');
    return ok({ owned_borders: owned, owned_gamepasses: gamepasses.map(Number) });
}

// GET /v1/auth/berts  (profile frames)
export async function getOwnedFrames(env, user) {
    let owned = await ownedItems(env, user.userId, 'bert');
    if (perksForEveryone(env)) {
        const frames = await getConfig(env, 'berts', []);
        const list = Array.isArray(frames) ? frames : Object.values(frames || {}).flat();
        owned = [
            ...new Set([
                ...owned,
                ...list.map((f) => f?.value ?? f?.link).filter(Boolean),
            ]),
        ];
    }
    return ok({ owned_berts: owned.map((value) => ({ value, link: value })) });
}

// Playtime -------------------------------------------------------------

// POST /v1/playtime/join  { placeId }   (nothing to store until they leave)
export async function playtimeJoin(request, env, user) {
    await readJson(request);
    return ok({});
}

// POST /v1/playtime/leave  { placeId, seconds }
export async function playtimeLeave(request, env, user) {
    await rateLimit(env, `playtime:${user.userId}`, 120, 3600);
    const body = await readJson(request);
    const placeId = positiveInt(body.placeId);
    const seconds = Math.min(positiveInt(body.seconds) || 0, 24 * 3600);
    if (!placeId || !seconds) return fail('placeId and seconds are required.');
    await env.DB.prepare(
        `INSERT INTO playtime_daily (user_id, day, place_id, seconds) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT(user_id, day, place_id) DO UPDATE SET seconds = MIN(86400, playtime_daily.seconds + excluded.seconds)`,
    )
        .bind(user.userId, dayKey(), placeId, seconds)
        .run();
    return ok({});
}

// GET /v1/playtime?period=week|month|all_time
export async function playtimeSummary(url, env, user) {
    const period = url.searchParams.get('period') || 'all_time';
    const days = { week: 7, month: 30 }[period];
    const since = days ? dayKey(now() - days * 86400) : '0000-00-00';
    const { results } = await env.DB.prepare(
        `SELECT place_id, SUM(seconds) AS seconds FROM playtime_daily
          WHERE user_id = ?1 AND day >= ?2 GROUP BY place_id ORDER BY seconds DESC LIMIT 200`,
    )
        .bind(user.userId, since)
        .all();
    return ok({
        playtime: results.map((r) => ({ placeId: r.place_id, seconds: r.seconds })),
    });
}

// GET /v1/users/:id/playtime/heatmap?granularity=day
export async function playtimeHeatmap(env, viewer, userId) {
    const end = dayKey();
    const start = dayKey(now() - 364 * 86400);
    const isOwner = viewer?.userId === userId;
    if (!isOwner) {
        const row = await env.DB.prepare(
            `SELECT value FROM user_settings WHERE user_id = ?1 AND key = 'public_playtime'`,
        )
            .bind(userId)
            .first();
        if (row?.value !== 'true') return ok({ start, end, buckets: [] });
    }
    const { results } = await env.DB.prepare(
        `SELECT day, place_id, seconds FROM playtime_daily
          WHERE user_id = ?1 AND day >= ?2 ORDER BY day`,
    )
        .bind(userId, start)
        .all();
    return ok({
        start,
        end,
        buckets: results.map((r) => ({ placeId: r.place_id, seconds: r.seconds, time: r.day })),
    });
}
