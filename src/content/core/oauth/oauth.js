// TODO Remove console logs

const STORAGE_KEY = 'roflux_oauth_verification';
const OAUTH_PROGRESS_KEY = 'roflux_oauth_progress';

import { callRobloxApi } from '../api.js';
import { getAuthenticatedUserId } from '../user.js';
import { shouldUseFallback, getValidFallbackToken } from './fallback.js';
import { getCurrentUserTierSync } from '../settings/handlesettings.js';
import { isRofluxApiEnabled } from '../rofluxApiAccess.js';
import * as cache from '../storage/cacheHandler.js';
import { rofluxApiUrl, ROBLOX_OAUTH_CLIENT_ID } from '../apiConfig.js';

let activeOAuthPromise = null;

export async function init() {
    try {
        if (!(await isRofluxApiEnabled())) {
            console.log('RoFlux: RoFlux API disabled, skipped OAuth sync.');
            return;
        }

        console.log('RoFlux: Script loaded. Syncing session...');

        const isDonator = getCurrentUserTierSync() >= 1;
        if (isDonator) {
            const token = await getValidAccessToken(true);
            if (token) {
                console.log('RoFlux: Session synchronized successfully.');
            } else {
                console.log('RoFlux: No active session or re-auth required.');
            }
        } else {
            console.log(
                'RoFlux: Non-donator detected, skipped auto OAuth sync.',
            );
        }
    } catch (error) {
        console.error('RoFlux: Error during script initialization', error);
    }
}

function clearOAuthProgress() {
    return chrome.storage.local.remove(OAUTH_PROGRESS_KEY);
}

function saveOAuthProgress(step, data = {}) {
    return chrome.storage.local.set({
        [OAUTH_PROGRESS_KEY]: {
            step,
            data,
            timestamp: Date.now(),
        },
    });
}

async function getOAuthProgress() {
    const storage = await chrome.storage.local.get(OAUTH_PROGRESS_KEY);
    return storage[OAUTH_PROGRESS_KEY] || null;
}

export async function getValidAccessToken(
    forceRefresh = false,
    lazyForNonDonators = true,
) {
    if (!(await isRofluxApiEnabled())) return null;

    const userId = await getAuthenticatedUserId();
    if (!userId) return null;

    const useFallback = await shouldUseFallback();
    if (useFallback) {
        console.log('RoFlux: Using fallback authentication (skipping OAuth)');
        await clearOAuthProgress();
        return await getValidFallbackToken(forceRefresh);
    }

    const isDonator = getCurrentUserTierSync() >= 1;

    const storage = await chrome.storage.local.get(STORAGE_KEY);
    let allVerifications = storage[STORAGE_KEY] || {};
    let storedVerification = allVerifications[userId];

    const isAccountSwitch =
        Object.keys(allVerifications).length > 0 && !storedVerification;

    const existingProgress = await getOAuthProgress();
    if (
        existingProgress?.data?.userId &&
        String(existingProgress.data.userId) !== String(userId)
    ) {
        console.log(
            'RoFlux: OAuth progress belongs to another user. Clearing.',
        );
        await clearOAuthProgress();
    }

    if (
        !isDonator &&
        lazyForNonDonators &&
        !storedVerification &&
        !isAccountSwitch
    ) {
        console.log(
            'RoFlux: Non-donator lazy mode - skipping OAuth generation until explicitly needed.',
        );
        return null;
    }

    if (!ROBLOX_OAUTH_CLIENT_ID) {
        return await getValidFallbackToken(forceRefresh);
    }

    if (!storedVerification || !storedVerification.accessToken) {
        const success = await startOAuthFlow(true);
        if (success) {
            const newStorage = await chrome.storage.local.get(STORAGE_KEY);
            return newStorage[STORAGE_KEY]?.[userId]?.accessToken || null;
        }
        console.log('RoFlux: OAuth failed, trying fallback...');
        await clearOAuthProgress();
        return await getValidFallbackToken(forceRefresh);
    }

    if (
        storedVerification &&
        String(storedVerification.robloxId) !== String(userId)
    ) {
        console.warn(
            'RoFlux: Stored OAuth ID mismatch. Proactively re-authenticating.',
        );
        const success = await startOAuthFlow(true);
        if (success) {
            const newStorage = await chrome.storage.local.get(STORAGE_KEY);
            return newStorage[STORAGE_KEY]?.[userId]?.accessToken || null;
        }
        console.log('RoFlux: OAuth failed (wrong user), trying fallback...');
        await clearOAuthProgress();
        return await getValidFallbackToken(forceRefresh);
    }

    if (!forceRefresh) {
        return storedVerification.accessToken;
    }

    const lastValidatedToken = await cache.get(
        'oauth_validation',
        String(userId),
        'local',
    );
    if (lastValidatedToken === storedVerification.accessToken) {
        return storedVerification.accessToken;
    }

    try {
        const response = await callRobloxApi({
            isRofluxApi: true,
            subdomain: 'apis',
            endpoint: '/v1/auth/settings',
            headers: {
                Authorization: `Bearer ${storedVerification.accessToken}`,
            },
            skipAutoAuth: true,
            noCache: true,
        });

        if (response.status === 401 || response.status === 403) {
            console.warn(
                `RoFlux: Session unauthorized (Status ${response.status}). Triggering re-auth...`,
            );
            if (!isDonator && lazyForNonDonators) {
                return null;
            }

            const success = await startOAuthFlow(true);
            if (success) {
                const updated = await chrome.storage.local.get(STORAGE_KEY);
                return updated[STORAGE_KEY]?.[userId]?.accessToken || null;
            }
            console.log('RoFlux: OAuth re-auth failed, trying fallback...');
            await clearOAuthProgress();
            return await getValidFallbackToken(true);
        }

        const updatedStorage = await chrome.storage.local.get(STORAGE_KEY);
        const validToken =
            updatedStorage[STORAGE_KEY]?.[userId]?.accessToken ||
            storedVerification.accessToken;

        if (response.ok) {
            await cache.set(
                'oauth_validation',
                String(userId),
                validToken,
                'local',
            );
        }

        return validToken;
    } catch (error) {
        console.error('RoFlux: Network error during token sync:', error);
        return storedVerification.accessToken;
    }
}

async function startOAuthFlow(silent = false) {
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    if (!silent) {
        console.warn(
            'RoFlux: Non-silent OAuth flow is not implemented as per the background-only request.',
        );
        return Promise.resolve(false);
    }

    if (activeOAuthPromise) return activeOAuthPromise;

    activeOAuthPromise = (async () => {
        try {
            const currentProgress = await getOAuthProgress();
            const now = Date.now();
            const elapsed = currentProgress
                ? now - (currentProgress.timestamp || 0)
                : Infinity;

            if (
                currentProgress &&
                currentProgress.step &&
                String(currentProgress.data?.userId) === String(userId)
            ) {
                if (elapsed < 60000) {
                    console.log('RoFlux: Resuming recent OAuth process...');
                    const success = await resumeOAuthFlow(
                        userId,
                        currentProgress,
                    );
                    if (success) return true;

                    console.log(
                        'RoFlux: Resumption attempt failed. Too recent to redo steps.',
                    );
                    return false;
                } else {
                    console.log(
                        'RoFlux: OAuth flow stale (> 1 min). Restarting.',
                    );
                    await clearOAuthProgress();
                }
            }

            console.log('RoFlux: Starting new OAuth flow...');

            console.log('RoFlux: Checking birthdate...');
            const birthResponse = await callRobloxApi({
                subdomain: 'users',
                endpoint: '/v1/birthdate',
                method: 'GET',
            });

            if (birthResponse.ok) {
                const data = await birthResponse.json();
                const { birthYear, birthMonth, birthDay } = data;

                const today = new Date();
                let age = today.getFullYear() - birthYear;
                const m = today.getMonth() + 1 - birthMonth;
                if (m < 0 || (m === 0 && today.getDate() < birthDay)) {
                    age--;
                }

                if (age < 13) {
                    console.log(
                        'RoFlux: User is under 13. Will use fallback auth.',
                    );
                    await clearOAuthProgress();
                    return false;
                }
            }

            await saveOAuthProgress('birthdate_checked', { userId });

            await saveOAuthProgress('existence_verified', { userId });

            try {
                console.log(
                    'RoFlux: Attempting direct OAuth authorization POST request...',
                );

                const response = await callRobloxApi({
                    subdomain: 'apis',
                    endpoint: '/oauth/v1/authorizations',
                    method: 'POST',
                    body: {
                        clientId: ROBLOX_OAUTH_CLIENT_ID,
                        responseTypes: ['Code'],
                        redirectUri:
                            rofluxApiUrl('/v1/auth/callback'),
                        scopes: [
                            { scopeType: 'openid', operations: ['read'] },
                            { scopeType: 'profile', operations: ['read'] },
                        ],
                        resourceInfos: [
                            {
                                owner: { id: userId.toString(), type: 'User' },
                                resources: {},
                            },
                        ],
                    },
                });

                if (response.ok) {
                    const authResponse = await response.json();
                    const locationUrl = authResponse.location;
                    if (!locationUrl) return false;

                    await saveOAuthProgress('got_auth_code', {
                        userId,
                        locationUrl,
                    });
                    return await resumeOAuthFlow(userId, {
                        step: 'got_auth_code',
                        data: { userId, locationUrl },
                    });
                }
            } catch (error) {
                console.error('RoFlux: OAuth authorization error', error);
                return false;
            }
        } catch (error) {
            console.error('RoFlux: OAuth flow failure', error);
            return false;
        }
    })();

    try {
        return await activeOAuthPromise;
    } finally {
        activeOAuthPromise = null;
    }
}

async function resumeOAuthFlow(userId, progress) {
    const { step, data } = progress;

    if (data?.userId && String(data.userId) !== String(userId)) {
        await clearOAuthProgress();
        return false;
    }

    try {
        if (step === 'birthdate_checked') {
            await saveOAuthProgress('existence_verified', { userId });
            return await resumeOAuthFlow(userId, {
                step: 'existence_verified',
                data: { userId },
            });
        }

        if (step === 'got_auth_code') {
            const storage = await chrome.storage.local.get(STORAGE_KEY);
            if (storage[STORAGE_KEY]?.[userId]?.accessToken) {
                console.log(
                    'RoFlux: Token already present, clearing progress.',
                );
                await clearOAuthProgress();
                return true;
            }

            const { locationUrl } = data;

            console.log('RoFlux: Resuming token fetch from callback...');
            const tokenResponse = await callRobloxApi({
                fullUrl: locationUrl,
                method: 'GET',
                isRofluxApi: true,
                skipAutoAuth: true,
                noCache: true,
            });

            if (!tokenResponse.ok) return false;

            const tokenData = await tokenResponse.json();
            if (
                tokenData.status === 'success' &&
                tokenData.access_token &&
                tokenData.user_id &&
                tokenData.username
            ) {
                const storage = await chrome.storage.local.get(STORAGE_KEY);
                const allVerifications = storage[STORAGE_KEY] || {};
                allVerifications[userId] = {
                    verified: true,
                    robloxId: tokenData.user_id,
                    username: tokenData.username,
                    accessToken: tokenData.access_token,
                    timestamp: Date.now(),
                };
                await chrome.storage.local.set({
                    [STORAGE_KEY]: allVerifications,
                });
                await clearOAuthProgress();
                return true;
            }
            return false;
        }

        if (step === 'existence_verified') {
            const response = await callRobloxApi({
                subdomain: 'apis',
                endpoint: '/oauth/v1/authorizations',
                method: 'POST',
                body: {
                    clientId: ROBLOX_OAUTH_CLIENT_ID,
                    responseTypes: ['Code'],
                    redirectUri: rofluxApiUrl('/v1/auth/callback'),
                    scopes: [
                        { scopeType: 'openid', operations: ['read'] },
                        { scopeType: 'profile', operations: ['read'] },
                    ],
                    resourceInfos: [
                        {
                            owner: { id: userId.toString(), type: 'User' },
                            resources: {},
                        },
                    ],
                },
            });

            if (response.ok) {
                const authResponse = await response.json();
                const locationUrl = authResponse.location;

                if (!locationUrl) {
                    console.error(
                        'RoFlux: OAuth authorization response did not contain a location URL.',
                    );
                    await clearOAuthProgress();
                    return false;
                }

                console.log(
                    'RoFlux: Got authorization code. Fetching token from callback URL...',
                );

                await saveOAuthProgress('got_auth_code', {
                    userId,
                    locationUrl,
                });

                return await resumeOAuthFlow(userId, {
                    step: 'got_auth_code',
                    data: { userId, locationUrl },
                });
            } else {
                console.error(
                    'RoFlux: OAuth authorization POST request failed with status ' +
                        response.status,
                );
                return false;
            }
        }

        console.warn('RoFlux: Unknown OAuth progress step:', step);
        return false;
    } catch (error) {
        console.error('RoFlux: Error resuming OAuth flow:', error);
        await clearOAuthProgress();
        return false;
    }
}
