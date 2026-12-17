// Sign-in: Roblox OAuth, the "favorite a game" fallback, and the existence check.
import {
    ok,
    fail,
    now,
    readJson,
    sha256Hex,
    randomHex,
    positiveInt,
    createSession,
    rateLimit,
    clientIp,
    HttpError,
} from './util.js';

const ROBLOX_TOKEN_URL = 'https://apis.roblox.com/oauth/v1/token';
const ROBLOX_USERINFO_URL = 'https://apis.roblox.com/oauth/v1/userinfo';
const FALLBACK_TTL = 10 * 60;

// GET /v1/auth/callback?code=...  (the extension fetches this URL itself
// after authorizing, and expects JSON back, not a redirect page)
export async function oauthCallback(request, env) {
    await rateLimit(env, `oauth:${clientIp(request)}`, 20, 60);
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    if (!code) return fail('Missing authorization code.', 400);
    if (!env.ROBLOX_CLIENT_ID || !env.ROBLOX_CLIENT_SECRET) {
        return fail('Roblox sign-in is not configured on this server.', 503);
    }

    const tokenRes = await fetch(ROBLOX_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            client_id: env.ROBLOX_CLIENT_ID,
            client_secret: env.ROBLOX_CLIENT_SECRET,
        }),
    });
    if (!tokenRes.ok) return fail('Roblox rejected the authorization code.', 401);
    const tokens = await tokenRes.json();

    const infoRes = await fetch(ROBLOX_USERINFO_URL, {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!infoRes.ok) return fail('Could not read the Roblox profile.', 502);
    const info = await infoRes.json();
    const userId = positiveInt(info.sub);
    if (!userId) return fail('Roblox returned no user ID.', 502);
    const username = info.preferred_username || info.nickname || info.name || '';

    // Roblox's own tokens are not kept: the API only needs to know who this is.
    const token = await createSession(env, userId, username, 'oauth');
    return ok({ access_token: token, user_id: userId, username });
}

function fallbackUniverses(env) {
    return String(env.FALLBACK_UNIVERSE_IDS || '')
        .split(',')
        .map((id) => positiveInt(id.trim()))
        .filter(Boolean);
}

// POST /v1/auth/fallback/initiate
export async function fallbackInitiate(request, env) {
    await rateLimit(env, `fb-init:${clientIp(request)}`, 10, 300);
    const body = await readJson(request);
    const userId = positiveInt(body.roblox_user_id);
    const secretHash = String(body.local_secret_hash || '');
    if (!userId || !/^[a-f0-9]{64}$/.test(secretHash)) {
        return fail('roblox_user_id and local_secret_hash are required.');
    }
    const universes = fallbackUniverses(env);
    if (!universes.length) {
        return fail('Backup sign-in is not configured on this server.', 503);
    }
    const universeId = universes[Math.floor(Math.random() * universes.length)];
    const verificationId = randomHex(16);
    const challenge = randomHex(16);
    const t = now();
    await env.DB.batch([
        env.DB.prepare(
            'DELETE FROM fallback_verifications WHERE created_at < ?1',
        ).bind(t - FALLBACK_TTL),
        env.DB.prepare(
            `INSERT INTO fallback_verifications
               (verification_id, user_id, universe_id, challenge, local_secret_hash, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
        ).bind(verificationId, userId, universeId, challenge, secretHash, t),
    ]);
    return ok({
        universe_id: universeId,
        challenge,
        verification_id: verificationId,
    });
}

async function hasFavorited(userId, universeId) {
    const res = await fetch(
        `https://games.roblox.com/v2/users/${userId}/favorite/games?limit=10&sortOrder=Desc`,
        { headers: { Accept: 'application/json' } },
    );
    if (!res.ok) return false;
    const data = await res.json();
    return (data.data || []).some((game) => Number(game.id) === universeId);
}

// POST /v1/auth/fallback/complete
export async function fallbackComplete(request, env) {
    await rateLimit(env, `fb-done:${clientIp(request)}`, 30, 300);
    const body = await readJson(request);
    const userId = positiveInt(body.roblox_user_id);
    const row = await env.DB.prepare(
        'SELECT * FROM fallback_verifications WHERE verification_id = ?1',
    )
        .bind(String(body.verification_id || ''))
        .first();

    if (
        !row ||
        row.user_id !== userId ||
        row.challenge !== String(body.challenge || '') ||
        row.created_at < now() - FALLBACK_TTL
    ) {
        return fail('This sign-in attempt has expired. Try again.', 403);
    }
    if ((await sha256Hex(String(body.local_secret || ''))) !== row.local_secret_hash) {
        return fail('Verification failed.', 403);
    }
    // 400 tells the extension to wait and retry (Roblox can be slow to update).
    if (!(await hasFavorited(userId, row.universe_id))) {
        return fail('The game is not in your favorites yet.', 400);
    }

    await env.DB.prepare(
        'DELETE FROM fallback_verifications WHERE verification_id = ?1',
    )
        .bind(row.verification_id)
        .run();
    const profile = await fetch(`https://users.roblox.com/v1/users/${userId}`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    const token = await createSession(env, userId, profile?.name, 'fallback');
    return ok({ accessToken: token, user_id: userId });
}

// GET /v1/auth/existence/:prefix  (k-anonymity: returns every account hash
// that starts with the 5-character prefix, never the IDs themselves)
export async function existence(env, prefix) {
    if (!/^[a-f0-9]{5}$/.test(prefix)) throw new HttpError(400, 'Bad prefix.');
    const { results } = await env.DB.prepare(
        `SELECT id_hash FROM users WHERE id_hash >= ?1 AND id_hash < ?2 LIMIT 500`,
    )
        .bind(prefix, prefix + 'g')
        .all();
    return ok({ matches: results.map((r) => r.id_hash) });
}
