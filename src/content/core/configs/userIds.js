export const CREATOR_USER_ID = '6200924900';

export const CONTRIBUTOR_USER_IDS = [];

export const TESTER_USER_IDS = [];

export const TRANSLATOR_USER_IDS = [];

export const ARTIST_USER_IDS = [];
export const RAT_BADGE_USER_ID = '';
export const BLAHAJ_BADGE_USER_ID = '';
export const CAM_BADGE_USER_ID = '';
export const alice_badge_user_id = '';
export const GILBERT_USER_ID = '';
export const Robux = '';

export const TRUSTED_USER_IDS = new Set(
    [
        CREATOR_USER_ID,
        ...CONTRIBUTOR_USER_IDS,
        ...TESTER_USER_IDS,
        ...TRANSLATOR_USER_IDS,
        RAT_BADGE_USER_ID,
        BLAHAJ_BADGE_USER_ID,
        CAM_BADGE_USER_ID,
        alice_badge_user_id,
        GILBERT_USER_ID,
    ]
        .filter(Boolean)
        .map((id) => String(id)),
);
