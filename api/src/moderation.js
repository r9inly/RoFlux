// Moderation of user-written profile text (status, pronouns):
// reports, bans, appeals and the moderator panel.
import {
    ok,
    fail,
    now,
    iso,
    readJson,
    positiveInt,
    getConfig,
    rateLimit,
    HttpError,
} from './util.js';

const MODERATED_KEYS = ['status', 'pronouns', 'user_tag'];

// Permission tiers used by the extension's moderation panel.
const PERMISSIONS = {
    get_reports: { tier: 1, url: '/v1/auth/moderator/content-reports' },
    get_appeals: { tier: 1, url: '/v1/auth/moderator/appeals' },
    get_user: { tier: 1, url: '/v1/auth/moderator/user/<user_id>' },
    resolve_report: { tier: 1, url: '/v1/auth/moderator/content-reports/resolve' },
    resolve_appeal: { tier: 1, url: '/v1/auth/moderator/appeal/resolve' },
    ban_user: { tier: 2, url: '/v1/auth/moderator/ban' },
    unban_user: { tier: 2, url: '/v1/auth/moderator/unban' },
    get_actions: { tier: 2, url: '/v1/auth/moderator/actions' },
    create_reason: { tier: 3, url: '/v1/auth/moderator/reasons' },
    scan_filters: { tier: 4, url: '/v1/auth/moderator/scan-filters' },
};

export async function moderatorTier(env, userId) {
    if (String(userId) === String(env.OWNER_USER_ID || '')) return 4;
    const row = await env.DB.prepare('SELECT tier FROM moderators WHERE user_id = ?1')
        .bind(userId)
        .first();
    return row?.tier || 0;
}

async function requireTier(env, user, tier) {
    if ((await moderatorTier(env, user.userId)) < tier) {
        throw new HttpError(403, 'You do not have permission to do that.');
    }
}

async function logAction(env, moderatorId, type, target, data) {
    await env.DB.prepare(
        `INSERT INTO moderator_actions (moderator_id, action_type, action_target, action_data, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)`,
    )
        .bind(moderatorId, type, target == null ? null : String(target), data ? JSON.stringify(data) : null, now())
        .run();
}

// Word filter --------------------------------------------------------------

export async function containsFilteredText(env, text) {
    const words = await getConfig(env, 'filter_words', []);
    if (!Array.isArray(words) || !words.length || !text) return false;
    const normalized = String(text).toLowerCase().replace(/[^a-z0-9]+/g, ' ');
    const squashed = normalized.replace(/ /g, '');
    return words.some((w) => {
        const word = String(w).toLowerCase().trim();
        if (!word) return false;
        return ` ${normalized} `.includes(` ${word} `) || (word.length >= 5 && squashed.includes(word));
    });
}

// Status -------------------------------------------------------------------

async function loadReason(env, reasonId) {
    if (!reasonId) return null;
    const r = await env.DB.prepare('SELECT * FROM moderation_reasons WHERE reason_id = ?1')
        .bind(reasonId)
        .first();
    return r ? formatReason(r) : null;
}

function formatReason(r) {
    return {
        reason_id: r.reason_id,
        title: r.title,
        description: r.description,
        moderation_status: r.moderation_status,
        disabled_features: JSON.parse(r.disabled_features || '[]'),
        duration_hours: r.duration_hours,
    };
}

// Returns the active moderation for a user, or null.
export async function getActiveModeration(env, userId) {
    const row = await env.DB.prepare('SELECT * FROM moderation WHERE user_id = ?1')
        .bind(userId)
        .first();
    if (!row || row.moderation_status <= 0) return null;
    if (row.expires_at && row.expires_at <= now()) return null;
    const reason = await loadReason(env, row.reason_id);
    return { ...row, disabled_features: reason?.disabled_features || ['status'] };
}

// GET /v1/auth/moderation/status
export async function moderationStatus(env, user) {
    const row = await env.DB.prepare('SELECT * FROM moderation WHERE user_id = ?1')
        .bind(user.userId)
        .first();
    const appeal = await env.DB.prepare(
        'SELECT * FROM appeals WHERE user_id = ?1 ORDER BY submitted_at DESC LIMIT 1',
    )
        .bind(user.userId)
        .first();
    const expired = row?.expires_at && row.expires_at <= now();
    const reason = row && !expired ? await loadReason(env, row.reason_id) : null;
    return ok({
        moderation: {
            moderation_status: row && !expired ? row.moderation_status : 0,
            moderation_reason: reason,
            public_moderator_note: row && !expired ? row.public_moderator_note : null,
            moderated_at: iso(row?.moderated_at),
            moderation_expires_at: row && !expired ? iso(row.expires_at) : null,
        },
        appeal: appeal
            ? {
                  appeal_status: appeal.status,
                  appeal_message: appeal.message,
                  appeal_response: appeal.response,
                  appeal_submitted_at: iso(appeal.submitted_at),
              }
            : { appeal_status: 0 },
    });
}

// POST /v1/auth/moderation/appeal  { message }
export async function submitAppeal(request, env, user) {
    await rateLimit(env, `appeal:${user.userId}`, 3, 86400);
    const body = await readJson(request);
    const message = String(body.message || '').trim();
    if (message.length < 10 || message.length > 2000) {
        return fail('Your appeal must be between 10 and 2000 characters.');
    }
    if (!(await getActiveModeration(env, user.userId))) {
        return fail('There is nothing to appeal.', 409);
    }
    const pending = await env.DB.prepare(
        'SELECT id FROM appeals WHERE user_id = ?1 AND status = 1',
    )
        .bind(user.userId)
        .first();
    if (pending) return fail('You already have an appeal waiting for review.', 409);
    const t = now();
    await env.DB.prepare(
        'INSERT INTO appeals (user_id, message, status, submitted_at, updated_at) VALUES (?1, ?2, 1, ?3, ?3)',
    )
        .bind(user.userId, message, t)
        .run();
    return ok({ message: 'Your appeal has been submitted.' });
}

// POST /v1/auth/moderation/report  { user_id, config_key }
export async function submitReport(request, env, user) {
    await rateLimit(env, `report:${user.userId}`, 20, 3600);
    const body = await readJson(request);
    const targetId = positiveInt(body.user_id);
    const key = String(body.config_key || '');
    if (!targetId || !MODERATED_KEYS.includes(key)) return fail('user_id and a valid config_key are required.');
    if (targetId === user.userId) return fail("You can't report yourself.");

    const content = await env.DB.prepare(
        'SELECT value FROM user_settings WHERE user_id = ?1 AND key = ?2',
    )
        .bind(targetId, key)
        .first();
    if (!content?.value) return fail('There is nothing to report.', 404);

    const t = now();
    let report = await env.DB.prepare(
        `SELECT report_id, content_snapshot FROM content_reports
          WHERE target_user_id = ?1 AND config_key = ?2 AND status = 0`,
    )
        .bind(targetId, key)
        .first();
    if (!report || report.content_snapshot !== content.value) {
        report = await env.DB.prepare(
            `INSERT INTO content_reports (target_user_id, config_key, content_snapshot, report_count,
                                          status, first_reported_at, last_reported_at)
             VALUES (?1, ?2, ?3, 0, 0, ?4, ?4) RETURNING report_id`,
        )
            .bind(targetId, key, content.value, t)
            .first();
    }
    const added = await env.DB.prepare(
        'INSERT OR IGNORE INTO content_report_reporters (report_id, reporter_id) VALUES (?1, ?2)',
    )
        .bind(report.report_id, user.userId)
        .run();
    if (!added.meta.changes) {
        return fail('You have already reported this.', 409);
    }
    await env.DB.prepare(
        'UPDATE content_reports SET report_count = report_count + 1, last_reported_at = ?2 WHERE report_id = ?1',
    )
        .bind(report.report_id, t)
        .run();
    return ok({ message: 'Thanks, your report has been sent to the moderators.' });
}

// Moderator panel ----------------------------------------------------------

// GET /v1/auth/moderator/check
export async function moderatorCheck(env, user) {
    const tier = await moderatorTier(env, user.userId);
    return ok({ is_moderator: tier > 0, moderator_tier: tier });
}

// GET /v1/auth/moderator/permissions
export async function moderatorPermissions(env, user) {
    return ok({ user_tier: await moderatorTier(env, user.userId), permissions: PERMISSIONS });
}

// GET /v1/auth/moderator/reasons
export async function listReasons(env, user) {
    await requireTier(env, user, 1);
    const { results } = await env.DB.prepare(
        'SELECT * FROM moderation_reasons ORDER BY reason_id',
    ).all();
    return ok({ reasons: results.map(formatReason) });
}

// POST /v1/auth/moderator/reasons
export async function createReason(request, env, user) {
    await requireTier(env, user, 3);
    const body = await readJson(request);
    const title = String(body.title || '').trim().slice(0, 100);
    const description = String(body.description || '').trim().slice(0, 1000);
    const status = Number(body.moderation_status);
    if (!title || !description || !(status >= 0 && status <= 4)) {
        return fail('title, description and a moderation_status from 0 to 4 are required.');
    }
    const features = (Array.isArray(body.disabled_features) ? body.disabled_features : [])
        .map(String)
        .filter((f) => MODERATED_KEYS.includes(f) || f === 'all');
    const hours = positiveInt(body.duration_hours);
    const reason = await env.DB.prepare(
        `INSERT INTO moderation_reasons (title, description, moderation_status, disabled_features, duration_hours, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6) RETURNING *`,
    )
        .bind(title, description, status, JSON.stringify(features), hours, now())
        .first();
    await logAction(env, user.userId, 'create_reason', reason.reason_id, { title });
    return ok({ message: 'Reason created.', reason: formatReason(reason) });
}

async function userProfile(env, targetId) {
    const row = await env.DB.prepare('SELECT * FROM moderation WHERE user_id = ?1')
        .bind(targetId)
        .first();
    const account = await env.DB.prepare('SELECT username, auth_method FROM users WHERE user_id = ?1')
        .bind(targetId)
        .first();
    const { results: badges } = await env.DB.prepare(
        'SELECT badge FROM user_badges WHERE user_id = ?1',
    )
        .bind(targetId)
        .all();
    const { results: history } = await env.DB.prepare(
        `SELECT config_key, content_value, created_at FROM moderated_content
          WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 50`,
    )
        .bind(targetId)
        .all();
    const badgeSet = new Set(badges.map((b) => b.badge));
    return {
        moderation_profile: {
            moderation_status: row?.moderation_status || 0,
            moderation_reason: await loadReason(env, row?.reason_id),
            moderated_by: row?.moderated_by || null,
            moderated_at: iso(row?.moderated_at),
            moderation_expires_at: iso(row?.expires_at),
            automated: !!row?.automated,
            internal_notes: row?.internal_notes || null,
            public_moderator_note: row?.public_moderator_note || null,
        },
        donator_info: {
            roblox_username: account?.username || null,
            donator_1: badgeSet.has('donator_1'),
            donator_2: badgeSet.has('donator_2'),
            donator_3: badgeSet.has('donator_3'),
            legacy_donator: badgeSet.has('legacy_donator'),
            total_donated: 0,
            moderator_tier: await moderatorTier(env, targetId),
            scope: account?.auth_method === 'fallback' ? 'fallback' : 'openid',
        },
        moderated_content_history: history.map((h) => ({
            config_key: h.config_key,
            content_value: h.content_value,
            created_at: iso(h.created_at),
        })),
    };
}

// GET /v1/auth/moderator/user/:id
export async function moderatorUser(env, user, targetId) {
    await requireTier(env, user, 1);
    return ok(await userProfile(env, targetId));
}

// Applies a ban: records the content, clears it, and sets the restriction.
async function applyBan(env, moderatorId, targetId, reason, configKey, note, automated = false) {
    const t = now();
    const keys = configKey && MODERATED_KEYS.includes(configKey) ? [configKey] : [];
    const statements = [];
    for (const key of keys) {
        const content = await env.DB.prepare(
            'SELECT value FROM user_settings WHERE user_id = ?1 AND key = ?2',
        )
            .bind(targetId, key)
            .first();
        if (content) {
            statements.push(
                env.DB.prepare(
                    'INSERT INTO moderated_content (user_id, config_key, content_value, created_at) VALUES (?1, ?2, ?3, ?4)',
                ).bind(targetId, key, content.value, t),
                env.DB.prepare('DELETE FROM user_settings WHERE user_id = ?1 AND key = ?2').bind(targetId, key),
            );
        }
    }
    statements.push(
        env.DB.prepare(
            `INSERT INTO moderation (user_id, moderation_status, reason_id, internal_notes, moderated_by,
                                     moderated_at, expires_at, automated)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
             ON CONFLICT(user_id) DO UPDATE SET
               moderation_status = excluded.moderation_status, reason_id = excluded.reason_id,
               internal_notes = excluded.internal_notes, moderated_by = excluded.moderated_by,
               moderated_at = excluded.moderated_at, expires_at = excluded.expires_at,
               automated = excluded.automated`,
        ).bind(
            targetId,
            reason.moderation_status,
            reason.reason_id,
            note || null,
            moderatorId,
            t,
            reason.duration_hours ? t + reason.duration_hours * 3600 : null,
            automated ? 1 : 0,
        ),
    );
    await env.DB.batch(statements);
}

// POST /v1/auth/moderator/ban  { user_id, reason_id, internal_note, config_key }
export async function banUser(request, env, user) {
    await requireTier(env, user, 2);
    const body = await readJson(request);
    const targetId = positiveInt(body.user_id);
    const reason = await loadReason(env, positiveInt(body.reason_id));
    if (!targetId || !reason) return fail('user_id and a valid reason_id are required.');
    if ((await moderatorTier(env, targetId)) >= (await moderatorTier(env, user.userId))) {
        return fail("You can't moderate someone at or above your own tier.", 403);
    }
    await applyBan(env, user.userId, targetId, reason, String(body.config_key || 'status'), String(body.internal_note || '').slice(0, 1000));
    await logAction(env, user.userId, 'ban', targetId, { reason_id: reason.reason_id, config_key: body.config_key });
    return ok({ message: `User ${targetId} has been moderated.` });
}

// POST /v1/auth/moderator/unban  { user_id }
export async function unbanUser(request, env, user) {
    await requireTier(env, user, 2);
    const body = await readJson(request);
    const targetId = positiveInt(body.user_id);
    if (!targetId) return fail('user_id is required.');
    await env.DB.prepare(
        'UPDATE moderation SET moderation_status = 0, expires_at = NULL WHERE user_id = ?1',
    )
        .bind(targetId)
        .run();
    await logAction(env, user.userId, 'unban', targetId);
    return ok({ message: `User ${targetId} has been unbanned.` });
}

// GET /v1/auth/moderator/actions
export async function listActions(env, user) {
    await requireTier(env, user, 2);
    const { results } = await env.DB.prepare(
        `SELECT a.*, u.username AS moderator_username FROM moderator_actions a
           LEFT JOIN users u ON u.user_id = a.moderator_id
          ORDER BY a.created_at DESC LIMIT 200`,
    ).all();
    return ok({
        actions: results.map((a) => ({
            action_id: a.action_id,
            moderator_id: String(a.moderator_id),
            moderator_username: a.moderator_username,
            action_type: a.action_type,
            action: a.action_type,
            action_target: a.action_target,
            target_id: a.action_target,
            action_data: a.action_data ? JSON.parse(a.action_data) : null,
            created_at: iso(a.created_at),
            timestamp: iso(a.created_at),
        })),
    });
}

// GET /v1/auth/moderator/appeals
export async function listAppeals(env, user) {
    await requireTier(env, user, 1);
    const { results } = await env.DB.prepare(
        `SELECT a.*, m.moderation_status, m.reason_id, m.moderated_by, m.internal_notes, m.automated
           FROM appeals a LEFT JOIN moderation m ON m.user_id = a.user_id
          ORDER BY a.submitted_at DESC LIMIT 200`,
    ).all();
    const appeals = [];
    for (const a of results) {
        const { results: history } = await env.DB.prepare(
            'SELECT config_key, content_value FROM moderated_content WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 10',
        )
            .bind(a.user_id)
            .all();
        appeals.push({
            roblox_user_id: a.user_id,
            appeal_message: a.message,
            appeal_status: a.status,
            appeal_response: a.response,
            appeal_submitted_at: iso(a.submitted_at),
            created_at: iso(a.submitted_at),
            updated_at: iso(a.updated_at),
            moderation_status: a.moderation_status || 0,
            moderation_reason: await loadReason(env, a.reason_id),
            moderated_by: a.moderated_by,
            internal_notes: a.internal_notes,
            automated: !!a.automated,
            moderated_content_history: history,
        });
    }
    return ok({ appeals });
}

// POST /v1/auth/moderator/appeal/resolve  { user_id, status: 2|3, response, internal_note }
export async function resolveAppeal(request, env, user) {
    await requireTier(env, user, 1);
    const body = await readJson(request);
    const targetId = positiveInt(body.user_id);
    const status = Number(body.status);
    if (!targetId || ![2, 3].includes(status)) return fail('user_id and status 2 (deny) or 3 (accept) are required.');
    const appeal = await env.DB.prepare(
        'SELECT id FROM appeals WHERE user_id = ?1 AND status = 1 ORDER BY submitted_at DESC LIMIT 1',
    )
        .bind(targetId)
        .first();
    if (!appeal) return fail('No pending appeal for that user.', 404);
    const t = now();
    const statements = [
        env.DB.prepare(
            'UPDATE appeals SET status = ?2, response = ?3, internal_note = ?4, updated_at = ?5 WHERE id = ?1',
        ).bind(appeal.id, status, String(body.response || '').slice(0, 2000), String(body.internal_note || '').slice(0, 1000), t),
    ];
    if (status === 3) {
        statements.push(
            env.DB.prepare('UPDATE moderation SET moderation_status = 0, expires_at = NULL WHERE user_id = ?1').bind(targetId),
        );
    }
    await env.DB.batch(statements);
    await logAction(env, user.userId, status === 3 ? 'appeal_accept' : 'appeal_deny', targetId);
    return ok({ message: status === 3 ? 'Appeal accepted.' : 'Appeal denied.' });
}

// GET /v1/auth/moderator/content-reports?status=0|1&sort_order=desc|asc
export async function listReports(url, env, user) {
    await requireTier(env, user, 1);
    const status = url.searchParams.get('status') === '1' ? 1 : 0;
    const order = url.searchParams.get('sort_order') === 'asc' ? 'ASC' : 'DESC';
    const limit = Math.min(positiveInt(url.searchParams.get('limit')) || 50, 200);
    const { results } = await env.DB.prepare(
        `SELECT r.*, u.username AS target_username FROM content_reports r
           LEFT JOIN users u ON u.user_id = r.target_user_id
          WHERE r.status = ?1 ORDER BY r.last_reported_at ${order} LIMIT ?2`,
    )
        .bind(status, limit)
        .all();
    return ok({
        reports: results.map((r) => ({
            report_id: r.report_id,
            target_user_id: r.target_user_id,
            target_username: r.target_username || String(r.target_user_id),
            config_key: r.config_key,
            content_snapshot: r.content_snapshot,
            report_count: r.report_count,
            status: r.status,
            first_reported_at: iso(r.first_reported_at),
            last_reported_at: iso(r.last_reported_at),
        })),
    });
}

// POST /v1/auth/moderator/content-reports/resolve  { report_id, action: 'accept'|'dismiss' }
export async function resolveReport(request, env, user) {
    await requireTier(env, user, 1);
    const body = await readJson(request);
    const report = await env.DB.prepare('SELECT * FROM content_reports WHERE report_id = ?1')
        .bind(positiveInt(body.report_id))
        .first();
    if (!report) return fail('Report not found.', 404);
    if (body.action === 'accept') {
        // Removes the reported text. It only also restricts the account if a
        // reason is set up as the default for confirmed reports.
        const defaultReason = await loadReason(env, (await getConfig(env, 'report_default_reason', null)) || null);
        if (defaultReason) {
            await applyBan(env, user.userId, report.target_user_id, defaultReason, report.config_key, `Report #${report.report_id}`);
        } else {
            await env.DB.batch([
                env.DB.prepare(
                    'INSERT INTO moderated_content (user_id, config_key, content_value, created_at) VALUES (?1, ?2, ?3, ?4)',
                ).bind(report.target_user_id, report.config_key, report.content_snapshot, now()),
                env.DB.prepare('DELETE FROM user_settings WHERE user_id = ?1 AND key = ?2 AND value = ?3').bind(
                    report.target_user_id,
                    report.config_key,
                    report.content_snapshot,
                ),
            ]);
        }
    }
    await env.DB.prepare('UPDATE content_reports SET status = 1 WHERE report_id = ?1')
        .bind(report.report_id)
        .run();
    await logAction(env, user.userId, `report_${body.action === 'accept' ? 'accept' : 'dismiss'}`, report.target_user_id, { report_id: report.report_id });
    return ok({ message: 'Report resolved.' });
}

// GET /v1/auth/moderator/scan-filters/status
export async function filterScanStatus(env, user) {
    await requireTier(env, user, 1);
    const row = await env.DB.prepare('SELECT * FROM filter_scan WHERE id = 1').first();
    return ok({
        is_active: !!row?.is_active,
        processed: row?.processed || 0,
        total: row?.total || 0,
        changes: row?.changes || 0,
        start_time: iso(row?.start_time),
        last_error: row?.last_error || null,
    });
}

// POST /v1/auth/moderator/scan-filters  — re-checks all public text against
// the current word filter and removes anything that now fails.
export async function startFilterScan(env, user) {
    await requireTier(env, user, 4);
    const t = now();
    const marks = MODERATED_KEYS.map((_, i) => `?${i + 1}`).join(',');
    const { results } = await env.DB.prepare(
        `SELECT user_id, key, value FROM user_settings WHERE key IN (${marks})`,
    )
        .bind(...MODERATED_KEYS)
        .all();
    let changes = 0;
    const statements = [];
    for (const row of results) {
        if (await containsFilteredText(env, row.value)) {
            changes++;
            statements.push(
                env.DB.prepare(
                    'INSERT INTO moderated_content (user_id, config_key, content_value, created_at) VALUES (?1, ?2, ?3, ?4)',
                ).bind(row.user_id, row.key, row.value, t),
                env.DB.prepare('DELETE FROM user_settings WHERE user_id = ?1 AND key = ?2').bind(row.user_id, row.key),
            );
        }
    }
    for (let i = 0; i < statements.length; i += 50) await env.DB.batch(statements.slice(i, i + 50));
    await env.DB.prepare(
        'UPDATE filter_scan SET is_active = 0, processed = ?1, total = ?1, changes = ?2, start_time = ?3, last_error = NULL WHERE id = 1',
    )
        .bind(results.length, changes, t)
        .run();
    await logAction(env, user.userId, 'filter_scan', null, { scanned: results.length, removed: changes });
    return ok({ message: `Scanned ${results.length} entries and removed ${changes}.` });
}
