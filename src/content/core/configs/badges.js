import { getAssets, isUsingOldRofluxLogo } from '../assets.js';
import {
    CREATOR_USER_ID,
    CONTRIBUTOR_USER_IDS,
    TESTER_USER_IDS,
    ARTIST_USER_IDS,
    TRANSLATOR_USER_IDS,
    Robux,
} from './userIds.js';

const assets = getAssets();
const ROFLUX_LOGO_ASSET_NAME = 'rofluxIcon';

// RoFlux creator badge: a gold crown on a dark coin.
const CREATOR_BADGE_ICON = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d5"/><stop offset=".55" stop-color="#ffd166"/><stop offset="1" stop-color="#f59e0b"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b2d33"/><stop offset="1" stop-color="#111214"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="url(#r)"/><circle cx="32" cy="32" r="28" fill="none" stroke="url(#g)" stroke-width="3"/><path d="M17 41.5 14.5 23l10 7.5L32 17l7.5 13.5 10-7.5L47 41.5Z" fill="url(#g)" stroke="#fff3c4" stroke-width="1.2" stroke-linejoin="round"/><rect x="17" y="44" width="30" height="5" rx="2.5" fill="url(#g)"/><circle cx="32" cy="17" r="2.6" fill="#fff"/><circle cx="14.5" cy="23" r="2.2" fill="#fff"/><circle cx="49.5" cy="23" r="2.2" fill="#fff"/></svg>',
)}`;

const DONATOR_BADGE_STYLES = {
    contributor: {
        filter: 'sepia(80%) saturate(300%) brightness(90%) hue-rotate(-20deg)',
    },
    legacy_donator: {
        filter: 'sepia(100%) saturate(600%) brightness(90%) hue-rotate(5deg)',
    },
    donator_1: {
        filter: 'sepia(1) saturate(1.8) hue-rotate(-35deg) brightness(0.8) contrast(1.2)',
    },
    donator_2: {
        filter: 'grayscale(1) brightness(1.3) contrast(1.2)',
    },
    donator_3: {
        filter: 'sepia(1) saturate(3) hue-rotate(5deg) brightness(1.1)',
    },
};

function getDonatorBadgeStyle(badgeName) {
    return isUsingOldRofluxLogo() ? DONATOR_BADGE_STYLES[badgeName] || {} : {};
}

function applyDynamicBadgeAssets() {
    for (const [badgeName, badge] of Object.entries(BADGE_CONFIG)) {
        badge.id = badgeName;

        if (badge.iconAssetName) {
            Object.defineProperty(badge, 'icon', {
                enumerable: true,
                get() {
                    return getAssets()[badge.iconAssetName];
                },
            });
        }

        if (badge.confettiAssetName) {
            Object.defineProperty(badge, 'confetti', {
                enumerable: true,
                get() {
                    return getAssets()[badge.confettiAssetName];
                },
            });
        }

        if (badge.oldLogoStyleName) {
            Object.defineProperty(badge, 'style', {
                enumerable: true,
                get() {
                    return getDonatorBadgeStyle(badge.oldLogoStyleName);
                },
            });
        }
    }
}

export const BADGE_CONFIG = {
    creator: {
        type: 'header',
        userIds: [CREATOR_USER_ID],
        icon: CREATOR_BADGE_ICON,
        tooltip: 'Creator of RoFlux',
        confettiAssetName: ROFLUX_LOGO_ASSET_NAME,
        style: {},
        alwaysShow: true,
        shiny: true,
    },
    contributor: {
        type: 'header',
        userIds: CONTRIBUTOR_USER_IDS,
        iconAssetName: 'contributorIcon',
        tooltip: 'RoFlux Contributor',
        confettiAssetName: 'contributorIcon',
        oldLogoStyleName: 'contributor',
        shiny: true,
        grayGlimmer: true,
        sparkles: true,
        themeColorIcon: true,
    },
    video_star: {
        type: 'header',
        userIds: [],
        iconAssetName: 'videoStarIcon',
        tooltip: 'Roblox Video Star',
        confettiAssetName: 'videoStarIcon',
        shiny: false,
        sparkles: false,
        themeColorIcon: true,
        size: '22px',
    },
    community_feedback_program: {
        type: 'header',
        userIds: [],
        // iconAssetName: 'communityFeedbackProgramIcon',
        builderIcon: 'two-people-speech-bubble',
        builderIconFilled: true,
        tooltip: 'Roblox Community Feedback Program',
        shiny: false,
        sparkles: false,
        themeColorIcon: true,
        size: '22px',
    },
    creator_events: {
        type: 'header',
        userIds: [],
        iconAssetName: 'creatorEventsIcon',
        tooltip: 'Roblox Creator Events',
        shiny: false,
        sparkles: false,
        themeColorIcon: true,
        size: '22px',
    },
    qa_tester: {
        type: 'header',
        userIds: [],
        builderIcon: 'lab-beaker',
        builderIconFilled: true,
        themeColorIcon: true,
        tooltip: 'Roblox QA Tester',
        valiantTooltip: 'Roblox Valiant QA Tester',
        programsTooltip: 'Roblox Early Access & Testing Programs',
        valiantColor: 'rgb(163 103 205)',
        shiny: false,
        sparkles: false,
        size: '22px',
    },
    community_safety_council: {
        type: 'header',
        userIds: [],
        builderIcon: 'shield-check',
        builderIconFilled: false,
        themeColorIcon: true,
        tooltip: 'Roblox Community Safety Council',
        shiny: false,
        sparkles: false,
        size: '22px',
    },
    // Roblox patched protected users :C

    protected_user: {
        type: 'header',
        userIds: [],
        builderIcon: 'shield-lock',
        builderIconFilled: true,
        themeColorIcon: true,
        tooltip:
            "This user is a Protected User. Roblox gives this status only to trusted top creators, and it makes their account impenetrable to false moderation action. Some Protected Users don't show this badge, and some verified users may have it too. If this user was verified in the past, they may also falsely have this badge.",
        shiny: false,
        sparkles: false,
        size: '22px',
    },
    translator: {
        type: 'header',
        userIds: TRANSLATOR_USER_IDS,
        builderIcon: 'language-characters',
        builderIconFilled: true,
        themeColorIcon: true,
        tooltip: 'RoFlux Translator',
        confetti: assets.translateIcon,
        size: '22px',
    },

    tester: {
        type: 'header',
        userIds: TESTER_USER_IDS,
        icon: assets.testerIcon,
        tooltip: 'RoFlux Lead Tester',
        confetti: assets.testerIcon,
        shiny: true,
        style: {
            filter: 'invert(76%) sepia(85%) saturate(1870%) hue-rotate(358deg) brightness(103%) contrast(106%)',
        },
        size: '28px',
    },
    artist: {
        type: 'header',
        userIds: ARTIST_USER_IDS,
        icon: assets.artistIcon,
        tooltip: 'RoFlux Artist',
        confetti: assets.artistIcon,
        shiny: true,
        size: '28px',
    },
    gilbert: {
        type: 'badge',
        userIds: [CREATOR_USER_ID],
        icon: CREATOR_BADGE_ICON,
        name: 'RoFlux Creator',
        tooltip: 'Creator of RoFlux',
        confettiAssetName: ROFLUX_LOGO_ASSET_NAME,
        alwaysShow: true,
    },
    robux: {
        type: 'header',
        userIds: [Robux],
        icon: assets.robux,
        name: 'Robux Lover',
        tooltip: 'Robux Lover',
        confetti: assets.robux,
    },
    legacy_donator: {
        type: 'header',
        userIds: [],
        iconAssetName: 'donatorDiamondIcon',
        tooltip:
            'Legacy Donator. Earned by donating to RoFlux before donator badges were a thing.',
        confettiAssetName: 'donatorDiamondIcon',
        oldLogoStyleName: 'legacy_donator',
        shiny: true,
    },
    donator_1: {
        type: 'header',
        userIds: [],
        iconAssetName: 'donatorTier1Icon',
        tooltip:
            "Donated any amount of Robux to help Support RoFlux's development.",
        url: 'https://www.roblox.com/games/store-section/6636123928',
        oldLogoStyleName: 'donator_1',
    },
    donator_2: {
        type: 'header',
        userIds: [],
        iconAssetName: 'donatorTier2Icon',
        tooltip:
            "Donated 200 or more Robux to help Support RoFlux's development.",
        url: 'https://www.roblox.com/games/store-section/6636123928',
        oldLogoStyleName: 'donator_2',
    },
    donator_3: {
        type: 'header',
        userIds: [],
        iconAssetName: 'donatorTier3Icon',
        tooltip:
            "Donated 500 or more Robux to help Support RoFlux's development.",
        url: 'https://www.roblox.com/games/store-section/6636123928',
        oldLogoStyleName: 'donator_3',
    },
};

applyDynamicBadgeAssets();
