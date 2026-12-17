// Crowdsourced server data. RoFlux users' extensions look servers up with
// their own Roblox session and report what they find; this API stores it and
// answers region, version and uptime queries.
import {
    ok,
    fail,
    now,
    iso,
    readJson,
    positiveInt,
    randomHex,
    rateLimit,
} from './util.js';

const ACTIVE_WINDOW = 12 * 3600; // a server not seen for 12h is treated as gone
const PRUNE_AFTER = 7 * 86400;
const CHECK_BATCH_SIZE = 40;
const CHECK_INTERVAL = 10 * 60;
const LEASE_SECONDS = 120;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IPV4_RE = /^(\d{1,3}\.){3}\d{1,3}$/;
const IPV6_RE = /^[0-9a-f:]{2,39}$/i;

const activeSince = () => now() - ACTIVE_WINDOW;

// POST /v1/auth/servers/submit  { place_id, servers: [...] }
export async function submitServers(request, env, user, ctx) {
    await rateLimit(env, `submit:${user.userId}`, 60, 60);
    const body = await readJson(request, 256 * 1024);
    const placeId = positiveInt(body.place_id);
    const servers = Array.isArray(body.servers) ? body.servers.slice(0, 100) : [];
    if (!placeId || !servers.length) return fail('place_id and servers are required.');

    const t = now();
    const statements = [];
    const datacenters = new Map();
    let accepted = 0;
    for (const s of servers) {
        const serverId = String(s?.server_id || '').toLowerCase();
        const ip = String(s?.ip_address || '');
        const dc = positiveInt(s?.datacenter_id);
        const version = positiveInt(s?.place_version);
        if (!UUID_RE.test(serverId) || !dc || !version) continue;
        if (!IPV4_RE.test(ip) && !IPV6_RE.test(ip)) continue;
        const claimed = positiveInt(s?.claim_time);
        const firstSeen =
            claimed && claimed > 1e12 ? Math.floor(claimed / 1000) : claimed || t;
        const channel =
            typeof s?.channel_name === 'string' ? s.channel_name.slice(0, 64) : null;
        statements.push(
            env.DB.prepare(
                `INSERT INTO servers (server_id, place_id, datacenter_id, ip_address, place_version,
                                      channel_name, first_seen, last_seen, active)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 1)
                 ON CONFLICT(server_id) DO UPDATE SET
                   last_seen = excluded.last_seen, active = 1,
                   place_version = excluded.place_version,
                   first_seen = MIN(servers.first_seen, excluded.first_seen)`,
            ).bind(serverId, placeId, dc, ip, version, channel, Math.min(firstSeen, t), t),
            env.DB.prepare(
                `INSERT OR IGNORE INTO place_versions (place_id, place_version, first_seen)
                 VALUES (?1, ?2, ?3)`,
            ).bind(placeId, version, Math.min(firstSeen, t)),
        );
        if (!datacenters.has(dc)) datacenters.set(dc, ip);
        accepted++;
    }
    for (const [dc, ip] of datacenters) {
        statements.push(
            env.DB.prepare(
                'INSERT OR IGNORE INTO datacenters (datacenter_id, sample_ip) VALUES (?1, ?2)',
            ).bind(dc, ip),
        );
    }
    if (statements.length) await env.DB.batch(statements);
    if (datacenters.size) ctx.waitUntil(locateDatacenters(env));
    return ok({ accepted });
}

// POST /process_servers  (old submission format with only IDs: nothing to store)
export async function legacyProcessServers(request) {
    await request.text();
    return ok({ accepted: 0 });
}

// Looks up where each new datacenter is from one of its server IPs.
// ip-api.com's free batch endpoint: 100 IPs per call, HTTP only.
export async function locateDatacenters(env) {
    const { results } = await env.DB.prepare(
        `SELECT datacenter_id, sample_ip FROM datacenters
          WHERE located_at = 0 OR (city IS NULL AND located_at < ?1) LIMIT 100`,
    )
        .bind(now() - 86400)
        .all();
    if (!results.length) return 0;

    const res = await fetch(
        'http://ip-api.com/batch?fields=status,country,countryCode,regionName,city,lat,lon,query',
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(results.map((r) => r.sample_ip)),
        },
    ).catch(() => null);
    if (!res?.ok) return 0;
    const answers = await res.json();
    const byIp = new Map(answers.map((a) => [a.query, a]));
    const t = now();
    await env.DB.batch(
        results.map((r) => {
            const a = byIp.get(r.sample_ip);
            const good = a?.status === 'success';
            return env.DB.prepare(
                `UPDATE datacenters SET city = ?2, region = ?3, country = ?4, country_name = ?5,
                        lat = ?6, lon = ?7, located_at = ?8 WHERE datacenter_id = ?1`,
            ).bind(
                r.datacenter_id,
                good ? a.city : null,
                good ? a.regionName : null,
                good ? a.countryCode : null,
                good ? a.country : null,
                good ? a.lat : null,
                good ? a.lon : null,
                t,
            );
        }),
    );
    return results.length;
}

// GET /v1/datacenters/list
export async function datacenterList(env) {
    const { results } = await env.DB.prepare(
        `SELECT datacenter_id, city, region, country, country_name, lat, lon
           FROM datacenters WHERE country IS NOT NULL AND lat IS NOT NULL`,
    ).all();
    const groups = new Map();
    for (const dc of results) {
        const key = `${dc.country}|${dc.region}|${dc.city}`;
        if (!groups.has(key)) {
            groups.set(key, {
                dataCenterIds: [],
                location: {
                    city: dc.city,
                    region: dc.region,
                    country: dc.country,
                    countryName: dc.country_name,
                    latLong: [String(dc.lat), String(dc.lon)],
                },
            });
        }
        groups.get(key).dataCenterIds.push(dc.datacenter_id);
    }
    return Response.json([...groups.values()]);
}

function serverRow(r, withNetwork = false) {
    const out = {
        server_id: r.server_id,
        place_version: r.place_version,
        first_seen: iso(r.first_seen),
        city: r.city || 'Unknown',
        region: r.region || 'Unknown',
        country: r.country || 'Unknown',
    };
    if (withNetwork) {
        out.ip_address = r.ip_address;
        out.datacenter_id = r.datacenter_id;
    }
    return out;
}

const SERVER_SELECT = `SELECT s.server_id, s.place_version, s.first_seen, s.ip_address,
                              s.datacenter_id, d.city, d.region, d.country
                         FROM servers s LEFT JOIN datacenters d ON d.datacenter_id = s.datacenter_id`;

function pageParams(url, max = 50) {
    const limit = Math.min(Math.max(positiveInt(url.searchParams.get('limit')) || 10, 1), max);
    const offset = Math.max(Number(url.searchParams.get('cursor')) || 0, 0);
    return { limit, offset };
}

function page(rows, limit, offset) {
    const more = rows.length > limit;
    return {
        servers: rows.slice(0, limit).map((r) => serverRow(r)),
        next_cursor: more ? String(offset + limit) : null,
    };
}

// GET /v1/servers/counts?place_id=
export async function serverCounts(url, env) {
    const placeId = positiveInt(url.searchParams.get('place_id'));
    if (!placeId) return fail('place_id is required.');
    const { results } = await env.DB.prepare(
        `SELECT d.country, d.region, d.city, COUNT(*) AS n
           FROM servers s LEFT JOIN datacenters d ON d.datacenter_id = s.datacenter_id
          WHERE s.place_id = ?1 AND s.active = 1 AND s.last_seen >= ?2
          GROUP BY d.country, d.region, d.city`,
    )
        .bind(placeId, activeSince())
        .all();
    const versions = await env.DB.prepare(
        `SELECT place_version, COUNT(*) AS n FROM servers
          WHERE place_id = ?1 AND active = 1 AND last_seen >= ?2
          GROUP BY place_version ORDER BY place_version DESC`,
    )
        .bind(placeId, activeSince())
        .all();

    const regions = {};
    const detailed = {};
    let total = 0;
    for (const r of results) {
        total += r.n;
        if (!r.country) continue;
        regions[r.country] = (regions[r.country] || 0) + r.n;
        const code = r.country === 'US' && r.region ? `US-${r.region}` : r.country;
        detailed[code] ??= { total_servers: 0, cities: {} };
        detailed[code].total_servers += r.n;
        if (r.city) detailed[code].cities[r.city] = (detailed[code].cities[r.city] || 0) + r.n;
    }
    const placeVersions = versions.results.map((v) => v.place_version);
    return ok({
        counts: {
            total_servers: total,
            regions,
            detailed_regions: detailed,
            place_versions: placeVersions,
            newest_place_version: placeVersions[0] ?? null,
            oldest_place_version: placeVersions.at(-1) ?? null,
        },
    });
}

// GET /v1/servers/region?place_id=&country=&city=  (or &region=CODE)
export async function serversByRegion(url, env) {
    const placeId = positiveInt(url.searchParams.get('place_id'));
    if (!placeId) return fail('place_id is required.');
    const { limit, offset } = pageParams(url, 50);
    let country = url.searchParams.get('country');
    const city = url.searchParams.get('city');
    const region = url.searchParams.get('region');
    if (!country && region) country = region.split('-')[0];
    if (!country) return fail('country or region is required.');

    const binds = [placeId, activeSince(), country.toUpperCase()];
    let where = 's.place_id = ?1 AND s.active = 1 AND s.last_seen >= ?2 AND d.country = ?3';
    if (city) {
        binds.push(city.toLowerCase());
        where += ` AND LOWER(d.city) = ?${binds.length}`;
    }
    binds.push(limit + 1, offset);
    const { results } = await env.DB.prepare(
        `${SERVER_SELECT} WHERE ${where} ORDER BY s.last_seen DESC
         LIMIT ?${binds.length - 1} OFFSET ?${binds.length}`,
    )
        .bind(...binds)
        .all();
    return ok(page(results, limit, offset));
}

async function serversOrdered(url, env, order) {
    const placeId = positiveInt(url.searchParams.get('place_id'));
    if (!placeId) return fail('place_id is required.');
    const { limit, offset } = pageParams(url, 50);
    const { results } = await env.DB.prepare(
        `${SERVER_SELECT} WHERE s.place_id = ?1 AND s.active = 1 AND s.last_seen >= ?2
         ORDER BY s.first_seen ${order} LIMIT ?3 OFFSET ?4`,
    )
        .bind(placeId, activeSince(), limit + 1, offset)
        .all();
    return ok(page(results, limit, offset));
}

// GET /v1/servers/oldest  and  /v1/servers/newest
export const oldestServers = (url, env) => serversOrdered(url, env, 'ASC');
export const newestServers = (url, env) => serversOrdered(url, env, 'DESC');

// GET /v1/servers/versions?place_id=&place_version=
export async function serversByVersion(url, env) {
    const placeId = positiveInt(url.searchParams.get('place_id'));
    const version = positiveInt(url.searchParams.get('place_version'));
    if (!placeId || !version) return fail('place_id and place_version are required.');
    const { limit, offset } = pageParams(url, 50);
    const { results } = await env.DB.prepare(
        `${SERVER_SELECT} WHERE s.place_id = ?1 AND s.place_version = ?2 AND s.active = 1
           AND s.last_seen >= ?3 ORDER BY s.last_seen DESC LIMIT ?4 OFFSET ?5`,
    )
        .bind(placeId, version, activeSince(), limit + 1, offset)
        .all();
    return ok(page(results, limit, offset));
}

// GET /v1/servers/details?place_id=&server_ids=a,b,c
export async function serverDetails(url, env) {
    const placeId = positiveInt(url.searchParams.get('place_id'));
    const ids = String(url.searchParams.get('server_ids') || '')
        .split(',')
        .map((id) => id.trim().toLowerCase())
        .filter((id) => UUID_RE.test(id))
        .slice(0, 100);
    if (!placeId || !ids.length) return ok({ servers: [] });
    const marks = ids.map((_, i) => `?${i + 2}`).join(',');
    const { results } = await env.DB.prepare(
        `${SERVER_SELECT} WHERE s.place_id = ?1 AND s.server_id IN (${marks})`,
    )
        .bind(placeId, ...ids)
        .all();
    return ok({ servers: results.map((r) => serverRow(r, true)) });
}

// GET /v1/games/history?place_id=
export async function placeHistory(url, env) {
    const placeId = positiveInt(url.searchParams.get('place_id'));
    if (!placeId) return fail('place_id is required.');
    const { results } = await env.DB.prepare(
        `SELECT place_version, first_seen FROM place_versions
          WHERE place_id = ?1 ORDER BY place_version DESC LIMIT 1000`,
    )
        .bind(placeId)
        .all();
    return ok({
        history: results.map((r) => ({
            place_version: r.place_version,
            first_seen: iso(r.first_seen),
        })),
    });
}

// GET /v1/auth/servers/check-batch  — hands a signed-in user a few servers
// to re-check with their own Roblox session.
export async function checkBatch(env, user) {
    await rateLimit(env, `check:${user.userId}`, 6, 600);
    const t = now();
    const { results } = await env.DB.prepare(
        `SELECT server_id, place_id FROM servers
          WHERE active = 1 AND last_checked < ?1 AND last_seen >= ?2
          ORDER BY last_checked ASC LIMIT ?3`,
    )
        .bind(t - CHECK_INTERVAL, activeSince(), CHECK_BATCH_SIZE)
        .all();
    if (!results.length) return ok({ lease: null, servers: [] });

    const lease = randomHex(16);
    const marks = results.map((_, i) => `?${i + 2}`).join(',');
    await env.DB.batch([
        env.DB.prepare('DELETE FROM check_leases WHERE expires_at < ?1').bind(t),
        env.DB.prepare(
            `UPDATE servers SET last_checked = ?1 WHERE server_id IN (${marks})`,
        ).bind(t, ...results.map((r) => r.server_id)),
        env.DB.prepare(
            'INSERT INTO check_leases (lease, user_id, server_ids, expires_at) VALUES (?1, ?2, ?3, ?4)',
        ).bind(lease, user.userId, JSON.stringify(results.map((r) => r.server_id)), t + LEASE_SECONDS),
    ]);
    return ok({
        lease,
        expires_in: LEASE_SECONDS,
        servers: results.map((r) => ({ server_id: r.server_id, place_id: r.place_id })),
    });
}

// POST /v1/auth/servers/check-results  { lease, results: [{server_id, active}] }
export async function checkResults(request, env, user) {
    const body = await readJson(request, 128 * 1024);
    const row = await env.DB.prepare(
        'SELECT server_ids, expires_at FROM check_leases WHERE lease = ?1 AND user_id = ?2',
    )
        .bind(String(body.lease || ''), user.userId)
        .first();
    if (!row || row.expires_at < now()) return fail('Lease expired.', 409);

    const leased = new Set(JSON.parse(row.server_ids));
    const t = now();
    const statements = [env.DB.prepare('DELETE FROM check_leases WHERE lease = ?1').bind(body.lease)];
    for (const r of Array.isArray(body.results) ? body.results : []) {
        const id = String(r?.server_id || '').toLowerCase();
        if (!leased.has(id)) continue;
        statements.push(
            r.active
                ? env.DB.prepare('UPDATE servers SET last_seen = ?2 WHERE server_id = ?1').bind(id, t)
                : env.DB.prepare('UPDATE servers SET active = 0 WHERE server_id = ?1').bind(id),
        );
    }
    await env.DB.batch(statements);
    return ok({ updated: statements.length - 1 });
}

// Daily clean-up, run from the cron trigger.
export async function pruneServers(env) {
    const t = now();
    await env.DB.batch([
        env.DB.prepare('UPDATE servers SET active = 0 WHERE active = 1 AND last_seen < ?1').bind(t - ACTIVE_WINDOW),
        env.DB.prepare('DELETE FROM servers WHERE last_seen < ?1').bind(t - PRUNE_AFTER),
        env.DB.prepare('DELETE FROM check_leases WHERE expires_at < ?1').bind(t),
        env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(t),
        env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?1').bind(t - 86400),
    ]);
}
