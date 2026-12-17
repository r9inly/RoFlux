// RoFlux API — Cloudflare Worker entry point.
import { preflight, withCors, json, ok, fail, HttpError, requireUser, getSessionUser, positiveInt, cached } from './util.js';
import * as auth from './auth.js';
import * as accounts from './accounts.js';
import * as servers from './servers.js';
import * as mod from './moderation.js';
import * as data from './data.js';
import { handleAdmin } from './admin.js';
import schemaSql from '../schema.sql';

// Creates the tables on first use, once per Worker instance.
let schemaReady = null;
function ensureSchema(env) {
    schemaReady ??= (async () => {
        const statements = schemaSql
            .split('\n')
            .map((line) => line.replace(/--.*$/, ''))
            .join('\n')
            .split(';')
            .map((sql) => sql.trim())
            .filter(Boolean)
            .map((sql) => env.DB.prepare(sql));
        await env.DB.batch(statements);
    })().catch((err) => {
        schemaReady = null;
        throw err;
    });
    return schemaReady;
}

async function route(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method;
    const GET = method === 'GET';
    const POST = method === 'POST';
    const user = () => requireUser(request, env);
    let m;

    // Health / root
    if (GET && path === '/') return ok({ name: 'RoFlux API' });

    // Config documents and public lookups
    if (GET && path === '/borders/config.json') return data.configDocument(env, 'borders', []);
    if (GET && path === '/berts/config.json') return data.configDocument(env, 'berts', []);
    if (GET && path === '/RoFlux/Settings/config.json') return data.configDocument(env, 'settings_locks', {});
    if (GET && path.startsWith('/api/status-page/')) return data.statusPage(env);
    if (GET && path === '/static/json/changelogs.json') return cached(request, ctx, 900, () => data.changelogs(env));
    if (GET && path === '/v1/currency/rates') return cached(request, ctx, 21600, () => data.currencyRates());
    if (GET && path === '/v1/rolimons/limiteds') return cached(request, ctx, 300, () => data.rolimonsItems());
    if (GET && (m = path.match(/^\/geolocation\/(-?\d{1,2})\.json$/))) {
        const lat = Number(m[1]);
        if (lat < -90 || lat > 89) return fail('Latitude out of range.', 404);
        return cached(request, ctx, 30 * 86400, async () => data.geolocationRow(lat));
    }
    if (GET && path === '/v1/datacenters/list') return cached(request, ctx, 300, () => servers.datacenterList(env));
    if (GET && path === '/v1/games/underrated') return data.underratedGames(env);
    if (GET && path === '/v1/donators/top') return data.emptyDonators();
    if (GET && path === '/v1/github/sponsors') return data.emptySponsors();
    if (POST && path === '/v1/channels/enrollments') return data.channelEnrollments(request, env);

    // Sign-in
    if (GET && path === '/v1/auth/callback') return auth.oauthCallback(request, env);
    if (POST && path === '/v1/auth/fallback/initiate') return auth.fallbackInitiate(request, env);
    if (POST && path === '/v1/auth/fallback/complete') return auth.fallbackComplete(request, env);
    if (GET && (m = path.match(/^\/v1\/auth\/existence\/([a-f0-9]{5})$/))) return auth.existence(env, m[1]);

    // Account
    if (GET && path === '/v1/auth/settings') return accounts.getOwnSettings(env, await user());
    if (POST && path === '/v1/auth/settings') return accounts.setOwnSetting(request, env, await user());
    if (GET && path === '/v1/auth/badges') return accounts.getBadges(env, await user());
    if (POST && path === '/v1/auth/badges/visibility') return accounts.setBadgeVisibility(request, env, await user());
    if (GET && path === '/v1/auth/borders') return accounts.getOwnedBorders(env, await user());
    if (GET && path === '/v1/auth/berts') return accounts.getOwnedFrames(env, await user());
    if (GET && path === '/v1/users/settings') return accounts.getPublicSettingsBatch(url, env);
    if (GET && (m = path.match(/^\/v1\/users\/(\d+)\/settings$/))) return accounts.getPublicSettings(env, positiveInt(m[1]));

    // Playtime
    if (POST && path === '/v1/playtime/join') return accounts.playtimeJoin(request, env, await user());
    if (POST && path === '/v1/playtime/leave') return accounts.playtimeLeave(request, env, await user());
    if (GET && path === '/v1/playtime') return accounts.playtimeSummary(url, env, await user());
    if (GET && (m = path.match(/^\/v1\/users\/(\d+)\/playtime\/heatmap$/))) {
        return accounts.playtimeHeatmap(env, await getSessionUser(request, env), positiveInt(m[1]));
    }

    // Servers
    if (POST && path === '/v1/auth/servers/submit') return servers.submitServers(request, env, await user(), ctx);
    if (GET && path === '/v1/auth/servers/check-batch') return servers.checkBatch(env, await user());
    if (POST && path === '/v1/auth/servers/check-results') return servers.checkResults(request, env, await user());
    if (POST && path === '/process_servers') return servers.legacyProcessServers(request);
    if (GET && path === '/v1/servers/counts') return servers.serverCounts(url, env);
    if (GET && path === '/v1/servers/region') return servers.serversByRegion(url, env);
    if (GET && path === '/v1/servers/oldest') return servers.oldestServers(url, env);
    if (GET && path === '/v1/servers/newest') return servers.newestServers(url, env);
    if (GET && path === '/v1/servers/versions') return servers.serversByVersion(url, env);
    if (GET && path === '/v1/servers/details') return servers.serverDetails(url, env);
    if (GET && path === '/v1/games/history') return servers.placeHistory(url, env);

    // Games
    if ((m = path.match(/^\/v1\/games\/(\d+)\/ai\/disclosure$/))) {
        const placeId = positiveInt(m[1]);
        if (GET) return data.getAiDisclosure(env, placeId);
        if (POST) return data.reportAiDisclosure(request, env, await user(), placeId);
    }
    if (GET && (m = path.match(/^\/v1\/games\/(\d+)\/moderation$/))) return data.gameModeration(env, positiveInt(m[1]));

    // Moderation (users)
    if (GET && path === '/v1/auth/moderation/status') return mod.moderationStatus(env, await user());
    if (POST && path === '/v1/auth/moderation/appeal') return mod.submitAppeal(request, env, await user());
    if (POST && path === '/v1/auth/moderation/report') return mod.submitReport(request, env, await user());

    // Moderation (moderators)
    if (GET && path === '/v1/auth/moderator/check') return mod.moderatorCheck(env, await user());
    if (GET && path === '/v1/auth/moderator/permissions') return mod.moderatorPermissions(env, await user());
    if (GET && path === '/v1/auth/moderator/reasons') return mod.listReasons(env, await user());
    if (POST && path === '/v1/auth/moderator/reasons') return mod.createReason(request, env, await user());
    if (GET && (m = path.match(/^\/v1\/auth\/moderator\/user\/(\d+)$/))) return mod.moderatorUser(env, await user(), positiveInt(m[1]));
    if (POST && path === '/v1/auth/moderator/ban') return mod.banUser(request, env, await user());
    if (POST && path === '/v1/auth/moderator/unban') return mod.unbanUser(request, env, await user());
    if (GET && path === '/v1/auth/moderator/actions') return mod.listActions(env, await user());
    if (GET && path === '/v1/auth/moderator/appeals') return mod.listAppeals(env, await user());
    if (POST && path === '/v1/auth/moderator/appeal/resolve') return mod.resolveAppeal(request, env, await user());
    if (GET && path === '/v1/auth/moderator/content-reports') return mod.listReports(url, env, await user());
    if (POST && path === '/v1/auth/moderator/content-reports/resolve') return mod.resolveReport(request, env, await user());
    if (GET && path === '/v1/auth/moderator/scan-filters/status') return mod.filterScanStatus(env, await user());
    if (POST && path === '/v1/auth/moderator/scan-filters') return mod.startFilterScan(env, await user());

    // Admin
    if (path.startsWith('/v1/admin/')) return handleAdmin(request, env, path);

    return fail('Not found.', 404);
}

export default {
    async fetch(request, env, ctx) {
        if (request.method === 'OPTIONS') return preflight();
        let response;
        try {
            await ensureSchema(env);
            response = await route(request, env, ctx);
        } catch (err) {
            if (err instanceof HttpError) {
                response = json({ status: 'error', message: err.message, ...err.extra }, err.status,
                    err.status === 429 && err.extra.retryAfter ? { 'Retry-After': String(err.extra.retryAfter) } : {});
            } else {
                console.error(err);
                response = json({ status: 'error', message: 'Internal error.' }, 500);
            }
        }
        return withCors(response);
    },

    // Cron: locate new datacenters every 10 minutes; daily clean-up at 04:00 UTC.
    async scheduled(event, env, ctx) {
        await ensureSchema(env);
        if (event.cron === '0 4 * * *') ctx.waitUntil(servers.pruneServers(env));
        else ctx.waitUntil(servers.locateDatacenters(env));
    },
};
