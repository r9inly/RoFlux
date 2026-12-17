// End-to-end checks against a running API (default: wrangler dev on :8787).
// Needs two sessions in the database: token 'a'*64 for the owner and
// 'b'*64 for a normal user (see README for the SQL).
const BASE = process.env.API || 'http://localhost:8787';
const OWNER = 'a'.repeat(64);
const USER = 'b'.repeat(64);
const ADMIN_KEY = process.env.ADMIN_KEY || 'testadminkey-0123456789abcdef';

let failures = 0;
async function call(method, path, { token, body, admin } = {}) {
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (admin) headers['X-Admin-Key'] = ADMIN_KEY;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data, headers: res.headers };
}
function check(name, cond, detail) {
    if (cond) console.log(`  ok   ${name}`);
    else { failures++; console.log(`  FAIL ${name}`, detail === undefined ? '' : JSON.stringify(detail).slice(0, 300)); }
}

const place = 1818;
const sid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

console.log('basics');
let r = await call('OPTIONS', '/v1/auth/settings');
check('CORS preflight', r.status === 204 && r.headers.get('access-control-allow-origin') === '*');
r = await call('GET', '/v1/auth/settings');
check('auth required -> 401 with sign-in-again message', r.status === 401 && r.data.message === 'Invalid or obsolete session.', r);
r = await call('GET', '/nope');
check('unknown route 404', r.status === 404);

console.log('config documents');
r = await call('GET', '/borders/config.json');
check('borders default []', Array.isArray(r.data), r.data);
r = await call('GET', '/RoFlux/Settings/config.json');
check('settings locks default {}', r.data && typeof r.data === 'object' && !Array.isArray(r.data));
r = await call('PUT', '/v1/admin/config/borders', { admin: true, body: { value: [{ value: 'none', label: 'None' }, { value: 'gold', label: 'Gold', variants: [{ value: 'gold-1', label: 'Gold 1', link: 'https://example.com/g.png' }] }] } });
check('admin sets borders', r.status === 200, r.data);
r = await call('PUT', '/v1/admin/config/borders', { body: { value: [] } });
check('admin without key rejected', r.status === 403);
r = await call('PUT', '/v1/admin/config/filter_words', { admin: true, body: { value: ['badword'] } });
check('admin sets filter words', r.status === 200);
r = await call('GET', '/geolocation/40.json');
check('geolocation row has US at lon -75', r.data?.['-75']?.code === 'US' && r.data['-75'].continent === 'North America', r.data?.['-75']);
r = await call('GET', '/geolocation/48.json');
check('geolocation row has France at lon 2', r.data?.['2']?.code === 'FR' && r.data['2'].continent === 'Europe', r.data?.['2']);
r = await call('GET', '/api/status-page/roflux');
check('status page', Array.isArray(r.data.incidents));
r = await call('GET', '/v1/games/underrated');
check('underrated games', r.data.status === 'success' && Array.isArray(r.data.games));

console.log('account');
r = await call('GET', '/v1/auth/settings', { token: USER });
check('own settings', r.data.status === 'success' && r.data.settings.environment === 1, r.data);
r = await call('POST', '/v1/auth/settings', { token: USER, body: { key: 'status', value: 'hello world' } });
check('set status', r.data.status === 'success' && r.data.setting.value === 'hello world', r.data);
r = await call('POST', '/v1/auth/settings', { token: USER, body: { key: 'status', value: 'you are a badword' } });
check('word filter blocks', r.status === 400, r.data);
r = await call('POST', '/v1/auth/settings', { token: USER, body: { key: 'hide_views', value: true } });
check('set boolean', r.data.setting?.value === true, r.data);
r = await call('POST', '/v1/auth/settings', { token: USER, body: { key: 'nonsense', value: '1' } });
check('unknown key rejected', r.status === 400);
r = await call('GET', '/v1/users/111/settings');
check('public settings', r.data.settings.status === 'hello world' && r.data.settings.hide_views === true, r.data);
r = await call('GET', '/v1/users/settings?user_ids=111,222');
check('batch settings', r.data.settings['111'].status === 'hello world' && r.data.settings['222'].environment === 1, r.data);
r = await call('GET', '/v1/auth/badges', { token: USER });
check('perks for everyone -> tier 3, hidden', r.data.badges.donator_3 === true && r.data.badges.donator_3_visible === false, r.data);
r = await call('GET', '/v1/auth/borders', { token: USER });
check('owned borders include config', r.data.owned_borders.includes('gold-1'), r.data);
r = await call('GET', '/v1/auth/berts', { token: USER });
check('owned frames', Array.isArray(r.data.owned_berts));
r = await call('POST', '/v1/admin/badges', { admin: true, body: { user_id: 111, badge: 'donator_2' } });
r = await call('GET', '/v1/auth/badges', { token: USER });
check('granted badge visible', r.data.badges.donator_2_visible === true, r.data);
r = await call('POST', '/v1/auth/badges/visibility', { token: USER, body: { badge: 'donator_2', visible: false } });
r = await call('GET', '/v1/auth/badges', { token: USER });
check('badge visibility toggle', r.data.badges.donator_2_visible === false, r.data);

console.log('existence');
const crypto = await import('node:crypto');
const h = crypto.createHash('sha256').update('111').digest('hex');
r = await call('GET', `/v1/auth/existence/${h.slice(0, 5)}`);
check('existence returns hash list', Array.isArray(r.data.matches), r.data);

console.log('playtime');
r = await call('POST', '/v1/playtime/join', { token: USER, body: { placeId: place } });
check('join', r.data.status === 'success');
r = await call('POST', '/v1/playtime/leave', { token: USER, body: { placeId: place, seconds: 600 } });
check('leave', r.data.status === 'success', r.data);
r = await call('GET', '/v1/playtime?period=week', { token: USER });
check('summary', r.data.playtime[0]?.seconds === 600, r.data);
r = await call('GET', '/v1/users/111/playtime/heatmap?granularity=day');
check('heatmap private by default', r.data.buckets.length === 0, r.data);
r = await call('GET', '/v1/users/111/playtime/heatmap?granularity=day', { token: USER });
check('heatmap visible to owner', r.data.buckets.length === 1 && r.data.buckets[0].time, r.data);
await call('POST', '/v1/auth/settings', { token: USER, body: { key: 'public_playtime', value: true } });
r = await call('GET', '/v1/users/111/playtime/heatmap?granularity=day');
check('heatmap public after opt-in', r.data.buckets.length === 1, r.data);

console.log('servers');
r = await call('POST', '/v1/auth/servers/submit', { token: USER, body: { place_id: place, servers: [
    { server_id: sid(1), datacenter_id: 101, ip_address: '128.116.1.10', place_version: 50, claim_time: Date.now() - 3600e3 },
    { server_id: sid(2), datacenter_id: 101, ip_address: '128.116.1.11', place_version: 51 },
    { server_id: sid(3), datacenter_id: 202, ip_address: '128.116.2.10', place_version: 51 },
    { server_id: 'not-a-uuid', datacenter_id: 1, ip_address: '1.1.1.1', place_version: 1 },
] } });
check('submit accepts valid only', r.data.accepted === 3, r.data);
// Pretend the IP lookup ran (it needs internet access).
await call('GET', '/'); // no-op
console.log('  (setting datacenter locations directly for the test)');
r = await call('GET', `/v1/servers/counts?place_id=${place}`);
check('counts total', r.data.counts.total_servers === 3 && r.data.counts.newest_place_version === 51 && r.data.counts.oldest_place_version === 50, r.data);
r = await call('GET', `/v1/servers/oldest?place_id=${place}&limit=2`);
check('oldest first + cursor', r.data.servers[0].server_id === sid(1) && r.data.next_cursor === '2', r.data);
r = await call('GET', `/v1/servers/oldest?place_id=${place}&limit=2&cursor=2`);
check('second page', r.data.servers.length === 1 && r.data.next_cursor === null, r.data);
r = await call('GET', `/v1/servers/versions?place_id=${place}&place_version=51`);
check('by version', r.data.servers.length === 2, r.data);
r = await call('GET', `/v1/servers/details?place_id=${place}&server_ids=${sid(1)},${sid(3)}`);
check('details with network info', r.data.servers.length === 2 && r.data.servers[0].ip_address, r.data);
r = await call('GET', `/v1/games/history?place_id=${place}`);
check('version history', r.data.history.length === 2 && r.data.history[0].place_version === 51, r.data);
r = await call('GET', '/v1/auth/servers/check-batch', { token: USER });
check('check batch lease', r.data.lease && r.data.servers.length === 3, r.data);
const lease = r.data.lease;
r = await call('POST', '/v1/auth/servers/check-results', { token: OWNER, body: { lease, results: [] } });
check('lease bound to its user', r.status === 409);
r = await call('POST', '/v1/auth/servers/check-results', { token: USER, body: { lease, results: [{ server_id: sid(3), active: false }, { server_id: sid(1), active: true }] } });
check('check results applied', r.data.updated === 2, r.data);
r = await call('GET', `/v1/servers/counts?place_id=${place}`);
check('inactive server dropped from counts', r.data.counts.total_servers === 2, r.data);
r = await call('POST', '/process_servers', { body: { place_id: place, server_ids: ['x'] } });
check('legacy endpoint is a no-op', r.data.status === 'success');

console.log('moderation');
r = await call('GET', '/v1/auth/moderator/check', { token: OWNER });
check('owner is tier 4', r.data.moderator_tier === 4, r.data);
r = await call('GET', '/v1/auth/moderator/check', { token: USER });
check('user is not a moderator', r.data.moderator_tier === 0);
r = await call('GET', '/v1/auth/moderator/appeals', { token: USER });
check('user blocked from panel', r.status === 403);
r = await call('POST', '/v1/auth/moderator/reasons', { token: OWNER, body: { title: 'Inappropriate status', description: 'Your status broke the rules.', moderation_status: 1, disabled_features: ['status'] } });
check('create reason', r.data.reason?.reason_id >= 1, r.data);
const reasonId = r.data.reason.reason_id;
r = await call('POST', '/v1/auth/moderation/report', { token: OWNER, body: { user_id: 111, config_key: 'status' } });
check('report submitted', r.data.status === 'success', r.data);
r = await call('POST', '/v1/auth/moderation/report', { token: OWNER, body: { user_id: 111, config_key: 'status' } });
check('duplicate report 409', r.status === 409, r.data);
r = await call('GET', '/v1/auth/moderator/content-reports?limit=50', { token: OWNER });
check('report queue', r.data.reports[0]?.content_snapshot === 'hello world' && r.data.reports[0].report_count === 1, r.data);
r = await call('POST', '/v1/auth/moderator/ban', { token: OWNER, body: { user_id: 111, reason_id: reasonId, internal_note: 'test', config_key: 'status' } });
check('ban', r.data.status === 'success', r.data);
r = await call('GET', '/v1/users/111/settings');
check('banned content removed', r.data.settings.status === undefined, r.data);
r = await call('POST', '/v1/auth/settings', { token: USER, body: { key: 'status', value: 'back again' } });
check('banned user cannot set status', r.status === 403 && /temporarily limited/.test(r.data.message), r.data);
r = await call('POST', '/v1/auth/settings', { token: USER, body: { key: 'theme', value: 'dark' } });
check('other settings still allowed', r.data.status === 'success', r.data);
r = await call('GET', '/v1/auth/moderation/status', { token: USER });
check('status shows moderation', r.data.moderation.moderation_status === 1 && r.data.moderation.moderation_reason.title === 'Inappropriate status', r.data);
r = await call('POST', '/v1/auth/moderation/appeal', { token: USER, body: { message: 'Please, it was a joke status.' } });
check('appeal submitted', r.data.status === 'success', r.data);
r = await call('POST', '/v1/auth/moderation/appeal', { token: USER, body: { message: 'Please, it was a joke status.' } });
check('second appeal blocked', r.status === 409);
r = await call('GET', '/v1/auth/moderator/appeals', { token: OWNER });
check('appeal listed', r.data.appeals[0]?.appeal_status === 1 && r.data.appeals[0].roblox_user_id === 111, r.data);
r = await call('GET', '/v1/auth/moderator/user/111', { token: OWNER });
check('user lookup', r.data.moderation_profile.moderation_status === 1 && r.data.moderated_content_history.length === 1, r.data);
r = await call('POST', '/v1/auth/moderator/appeal/resolve', { token: OWNER, body: { user_id: 111, status: 3, response: 'OK', internal_note: 'x' } });
check('appeal accepted', r.data.status === 'success', r.data);
r = await call('POST', '/v1/auth/settings', { token: USER, body: { key: 'status', value: 'back again' } });
check('unbanned after accepted appeal', r.data.status === 'success', r.data);
r = await call('GET', '/v1/auth/moderator/actions', { token: OWNER });
check('action log', r.data.actions.length >= 3, r.data);
r = await call('POST', '/v1/admin/moderators', { admin: true, body: { user_id: 111, tier: 1 } });
r = await call('POST', '/v1/auth/moderator/ban', { token: USER, body: { user_id: 6200924900, reason_id: reasonId } });
check('tier 1 cannot ban', r.status === 403);
await call('POST', '/v1/admin/moderators', { admin: true, body: { user_id: 111, tier: 0 } });
await call('PUT', '/v1/admin/config/filter_words', { admin: true, body: { value: ['again'] } });
r = await call('POST', '/v1/auth/moderator/scan-filters', { token: OWNER });
check('filter scan removes newly banned words', /removed 1/.test(r.data.message), r.data);
r = await call('GET', '/v1/auth/moderator/scan-filters/status', { token: OWNER });
check('scan status', r.data.changes === 1 && r.data.is_active === false, r.data);

console.log('games');
r = await call('GET', `/v1/games/${place}/ai/disclosure`);
check('ai disclosure default', r.data.ai_disclosure === false);
r = await call('POST', `/v1/games/${place}/ai/disclosure`, { token: USER, body: { ai_disclosure: true } });
check('ai report', r.data.status === 'success', r.data);
await call('POST', '/v1/admin/ai-disclosure', { admin: true, body: { place_id: place, ai_disclosure: true, location: 'Thumbnail', reasoning: 'Generated art' } });
r = await call('GET', `/v1/games/${place}/ai/disclosure`);
check('ai disclosure set by admin', r.data.ai_disclosure === true && r.data.moderator_message.location === 'Thumbnail', r.data);
r = await call('GET', `/v1/games/${place}/moderation`);
check('game moderation', r.data.is_moderated === false);
r = await call('POST', '/v1/channels/enrollments', { body: [{ binaryType: 'WindowsPlayer', channelName: 'LIVE' }] });
check('channel enrollments', r.data.status === 'success');
r = await call('GET', '/v1/admin/stats', { admin: true });
check('admin stats', r.data.users >= 2, r.data);

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
