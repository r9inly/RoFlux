// Shared helpers for the RoFlux API.

export const now = () => Math.floor(Date.now() / 1000);
export const iso = (seconds) =>
    seconds ? new Date(seconds * 1000).toISOString() : null;

const CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers':
        'Authorization, Content-Type, Accept, X-Admin-Key, X-RoFlux-User-Agent, X-Api-Key',
    'Access-Control-Max-Age': '86400',
};

export function withCors(response) {
    const res = new Response(response.body, response);
    for (const [k, v] of Object.entries(CORS_HEADERS)) res.headers.set(k, v);
    return res;
}

export function preflight() {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export function json(data, status = 200, headers = {}) {
    return new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json', ...headers },
    });
}

export const ok = (data = {}, status = 200) =>
    json({ status: 'success', ...data }, status);

export const fail = (message, status = 400, extra = {}) =>
    json({ status: 'error', message, ...extra }, status);

export class HttpError extends Error {
    constructor(status, message, extra = {}) {
        super(message);
        this.status = status;
        this.extra = extra;
    }
}

export async function readJson(request, maxBytes = 64 * 1024) {
    const text = await request.text();
    if (text.length > maxBytes) throw new HttpError(413, 'Request too large.');
    if (!text) return {};
    try {
        const body = JSON.parse(text);
        return body && typeof body === 'object' ? body : {};
    } catch {
        throw new HttpError(400, 'Invalid JSON body.');
    }
}

export async function sha256Hex(text) {
    const data = new TextEncoder().encode(String(text));
    const hash = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(hash)]
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

export function randomHex(bytes = 32) {
    const buf = new Uint8Array(bytes);
    crypto.getRandomValues(buf);
    return [...buf].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function toInt(value, fallback = null) {
    const n = Number(value);
    return Number.isSafeInteger(n) ? n : fallback;
}

export function positiveInt(value) {
    const n = toInt(value);
    return n !== null && n > 0 ? n : null;
}

export function dayKey(seconds = now()) {
    return new Date(seconds * 1000).toISOString().slice(0, 10);
}

// Sessions ---------------------------------------------------------------

const SESSION_DAYS = 90;

export async function createSession(env, userId, username, method) {
    const token = randomHex(32);
    const t = now();
    const idHash = await sha256Hex(String(userId));
    await env.DB.batch([
        env.DB.prepare(
            `INSERT INTO users (user_id, username, id_hash, auth_method, created_at, last_seen)
             VALUES (?1, ?2, ?3, ?4, ?5, ?5)
             ON CONFLICT(user_id) DO UPDATE SET
               username = COALESCE(excluded.username, users.username),
               auth_method = excluded.auth_method,
               last_seen = excluded.last_seen`,
        ).bind(userId, username || null, idHash, method, t),
        env.DB.prepare(
            `INSERT INTO sessions (token_hash, user_id, created_at, expires_at)
             VALUES (?1, ?2, ?3, ?4)`,
        ).bind(await sha256Hex(token), userId, t, t + SESSION_DAYS * 86400),
    ]);
    return token;
}

export async function getSessionUser(request, env) {
    const header = request.headers.get('Authorization') || '';
    const match = header.match(/^Bearer\s+([a-f0-9]{64})$/i);
    if (!match) return null;
    const row = await env.DB.prepare(
        `SELECT s.user_id, s.expires_at, u.username
           FROM sessions s LEFT JOIN users u ON u.user_id = s.user_id
          WHERE s.token_hash = ?1`,
    )
        .bind(await sha256Hex(match[1].toLowerCase()))
        .first();
    if (!row || row.expires_at < now()) return null;
    return { userId: row.user_id, username: row.username };
}

// The extension treats this exact message as "sign in again".
export const INVALID_SESSION = 'Invalid or obsolete session.';

export async function requireUser(request, env) {
    const user = await getSessionUser(request, env);
    if (!user) throw new HttpError(401, INVALID_SESSION);
    return user;
}

// Config documents ------------------------------------------------------

export async function getConfig(env, name, fallback) {
    const row = await env.DB.prepare('SELECT value FROM config WHERE name = ?1')
        .bind(name)
        .first();
    if (!row) return fallback;
    try {
        return JSON.parse(row.value);
    } catch {
        return fallback;
    }
}

export async function setConfig(env, name, value) {
    await env.DB.prepare(
        `INSERT INTO config (name, value, updated_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(name) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
        .bind(name, JSON.stringify(value), now())
        .run();
}

// Rate limiting (fixed window, per bucket) -------------------------------

export async function rateLimit(env, bucket, limit, windowSeconds) {
    const t = now();
    const windowStart = t - (t % windowSeconds);
    const row = await env.DB.prepare(
        `INSERT INTO rate_limits (bucket, window_start, count) VALUES (?1, ?2, 1)
         ON CONFLICT(bucket) DO UPDATE SET
           count = CASE WHEN rate_limits.window_start = excluded.window_start
                        THEN rate_limits.count + 1 ELSE 1 END,
           window_start = excluded.window_start
         RETURNING count`,
    )
        .bind(bucket, windowStart)
        .first();
    if (row && row.count > limit) {
        throw new HttpError(429, 'Too many requests. Try again shortly.', {
            retryAfter: windowStart + windowSeconds - t,
        });
    }
}

export function clientIp(request) {
    return request.headers.get('CF-Connecting-IP') || 'unknown';
}

// Edge cache for public GET responses -----------------------------------

export async function cached(request, ctx, ttlSeconds, produce) {
    const cache = caches.default;
    const url = new URL(request.url);
    url.searchParams.delete('_RoFluxRequest');
    const key = new Request(url.toString(), { method: 'GET' });
    const hit = await cache.match(key);
    if (hit) return hit;
    const fresh = await produce();
    if (fresh.ok) {
        const res = new Response(fresh.body, fresh);
        res.headers.set('Cache-Control', `public, max-age=${ttlSeconds}`);
        ctx.waitUntil(cache.put(key, res.clone()));
        return res;
    }
    return fresh;
}
