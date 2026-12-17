// Admin endpoints for the owner. Authorize with the X-Admin-Key header
// (the ADMIN_KEY secret) or by signing in as OWNER_USER_ID.
import { ok, fail, now, readJson, positiveInt, getConfig, setConfig, getSessionUser, sha256Hex, HttpError } from './util.js';

const CONFIG_NAMES = new Set([
    'borders',
    'berts',
    'settings_locks',
    'underrated_games',
    'filter_words',
    'status_page',
    'report_default_reason',
]);

function timingSafeEqual(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

export async function requireAdmin(request, env) {
    const key = request.headers.get('X-Admin-Key');
    if (key && env.ADMIN_KEY && env.ADMIN_KEY.length >= 24) {
        if (timingSafeEqual(await sha256Hex(key), await sha256Hex(env.ADMIN_KEY))) return { userId: Number(env.OWNER_USER_ID) || 0 };
    }
    const user = await getSessionUser(request, env);
    if (user && String(user.userId) === String(env.OWNER_USER_ID || '')) return user;
    throw new HttpError(403, 'Admin access required.');
}

export async function handleAdmin(request, env, path) {
    await requireAdmin(request, env);
    const method = request.method;

    // GET|PUT /v1/admin/config/:name
    let m = path.match(/^\/v1\/admin\/config\/([a-z_:0-9]+)$/);
    if (m) {
        const name = m[1];
        if (!CONFIG_NAMES.has(name) && !name.startsWith('game_moderation:')) return fail('Unknown config name.', 404);
        if (method === 'GET') return ok({ name, value: await getConfig(env, name, null) });
        if (method === 'PUT') {
            const body = await readJson(request, 512 * 1024);
            await setConfig(env, name, body.value);
            return ok({ name });
        }
    }

    if (method === 'POST' && path === '/v1/admin/moderators') {
        const body = await readJson(request);
        const userId = positiveInt(body.user_id);
        const tier = Number(body.tier);
        if (!userId || !(tier >= 0 && tier <= 4)) return fail('user_id and tier 0-4 are required.');
        if (tier === 0) await env.DB.prepare('DELETE FROM moderators WHERE user_id = ?1').bind(userId).run();
        else
            await env.DB.prepare(
                'INSERT INTO moderators (user_id, tier) VALUES (?1, ?2) ON CONFLICT(user_id) DO UPDATE SET tier = excluded.tier',
            )
                .bind(userId, tier)
                .run();
        return ok({ user_id: userId, tier });
    }

    if (method === 'POST' && path === '/v1/admin/badges') {
        const body = await readJson(request);
        const userId = positiveInt(body.user_id);
        const badge = String(body.badge || '').slice(0, 40);
        if (!userId || !/^[a-z0-9_]+$/.test(badge)) return fail('user_id and badge are required.');
        // Optional https image for the badge (custom badges), shown on profiles
        const image = body.image ? String(body.image).slice(0, 400) : '';
        if (image && !/^https:\/\/[^\s"'<>]+$/.test(image)) return fail('image must be an https URL.');
        if (body.grant === false)
            await env.DB.prepare('DELETE FROM user_badges WHERE user_id = ?1 AND badge = ?2').bind(userId, badge).run();
        else
            await env.DB.prepare('INSERT OR IGNORE INTO user_badges (user_id, badge, visible) VALUES (?1, ?2, 1)')
                .bind(userId, badge)
                .run();
        if (image)
            await env.DB.prepare('INSERT INTO badge_images (badge, image) VALUES (?1, ?2) ON CONFLICT(badge) DO UPDATE SET image = excluded.image')
                .bind(badge, image)
                .run();
        return ok({ user_id: userId, badge, granted: body.grant !== false, image: image || null });
    }

    if (method === 'POST' && path === '/v1/admin/items') {
        const body = await readJson(request);
        const userId = positiveInt(body.user_id);
        const kind = String(body.kind || '');
        const value = String(body.value || '').slice(0, 400);
        if (!userId || !['border', 'bert', 'gamepass'].includes(kind) || !value) {
            return fail('user_id, kind (border|bert|gamepass) and value are required.');
        }
        if (body.grant === false)
            await env.DB.prepare('DELETE FROM owned_items WHERE user_id = ?1 AND kind = ?2 AND value = ?3').bind(userId, kind, value).run();
        else
            await env.DB.prepare('INSERT OR IGNORE INTO owned_items (user_id, kind, value) VALUES (?1, ?2, ?3)')
                .bind(userId, kind, value)
                .run();
        return ok({ user_id: userId, kind, value, granted: body.grant !== false });
    }

    if (method === 'POST' && path === '/v1/admin/ai-disclosure') {
        const body = await readJson(request);
        const placeId = positiveInt(body.place_id);
        if (!placeId) return fail('place_id is required.');
        await env.DB.prepare(
            `INSERT INTO ai_disclosures (place_id, ai_disclosure, location, reasoning, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5)
             ON CONFLICT(place_id) DO UPDATE SET ai_disclosure = excluded.ai_disclosure,
               location = excluded.location, reasoning = excluded.reasoning, updated_at = excluded.updated_at`,
        )
            .bind(placeId, body.ai_disclosure ? 1 : 0, String(body.location || '').slice(0, 300), String(body.reasoning || '').slice(0, 1000), now())
            .run();
        return ok({ place_id: placeId });
    }

    if (method === 'GET' && path === '/v1/admin/stats') {
        const q = (sql) => env.DB.prepare(sql).first();
        const [users, sessions, servers, active, datacenters, reports, appeals, aiReports] = await Promise.all([
            q('SELECT COUNT(*) AS n FROM users'),
            q('SELECT COUNT(*) AS n FROM sessions'),
            q('SELECT COUNT(*) AS n FROM servers'),
            q('SELECT COUNT(*) AS n FROM servers WHERE active = 1'),
            q('SELECT COUNT(*) AS n FROM datacenters'),
            q('SELECT COUNT(*) AS n FROM content_reports WHERE status = 0'),
            q('SELECT COUNT(*) AS n FROM appeals WHERE status = 1'),
            q('SELECT COUNT(*) AS n FROM ai_reports'),
        ]);
        return ok({
            users: users.n,
            sessions: sessions.n,
            servers: servers.n,
            active_servers: active.n,
            datacenters: datacenters.n,
            pending_reports: reports.n,
            pending_appeals: appeals.n,
            ai_reports: aiReports.n,
        });
    }

    return fail('Not found.', 404);
}
