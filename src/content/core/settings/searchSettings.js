// Settings search: matches whole words (or the start of words), understands
// common synonyms, and ranks results so the setting you meant comes first.
import { intentScore } from './settingPlaces.js';

// Each group: any word in it also finds the others.
const SYNONYM_GROUPS = [
    [
        'ad',
        'ads',
        'advert',
        'adverts',
        'advertising',
        'advertisement',
        'sponsored',
        'sponsor',
        'upsell',
        'upsells',
        'promo',
        'promotion',
        'promoted',
    ],
    ['popup', 'popups', 'pop-up', 'modal', 'prompt', 'dialog', 'overlay'],
    ['hide', 'hidden', 'remove', 'disable', 'block', 'tone'],
    ['show', 'display', 'see', 'view', 'reveal'],
    ['server', 'servers', 'instance', 'instances'],
    ['game', 'games', 'experience', 'experiences', 'place', 'places'],
    ['friend', 'friends', 'buddy', 'connections'],
    ['robux', 'money', 'currency', 'r$'],
    ['spending', 'spent', 'purchases', 'transactions'],
    ['theme', 'themes', 'color', 'colors', 'colour', 'colours', 'look'],
    ['region', 'regions', 'location', 'country', 'ping'],
    ['avatar', 'character', 'outfit'],
    ['item', 'items', 'accessory', 'accessories', 'catalog', 'marketplace'],
    ['trade', 'trades', 'trading', 'value', 'values', 'rolimons'],
    ['group', 'groups', 'community', 'communities'],
    ['badge', 'badges'],
    ['border', 'borders', 'frame', 'frames', 'cosmetic', 'cosmetics'],
    ['sidebar', 'nav', 'navigation', 'menu'],
    ['playtime', 'hours', 'played', 'time'],
    ['privacy', 'private', 'hidden', 'streamer'],
];

const SYNONYMS = new Map();
for (const group of SYNONYM_GROUPS) {
    for (const word of group) {
        const set = SYNONYMS.get(word) || new Set();
        group.forEach((other) => set.add(other));
        SYNONYMS.set(word, set);
    }
}

const STOP_WORDS = new Set([
    'the',
    'a',
    'an',
    'to',
    'of',
    'for',
    'on',
    'in',
    'and',
    'or',
    'my',
    'how',
    'i',
    'is',
    'me',
    'make',
    'want',
    'can',
    'do',
    'please',
    'roblox',
    'stop',
    'let',
    'it',
]);

function stem(word) {
    if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
    if (word.length > 4 && word.endsWith('ing')) return word.slice(0, -3);
    if (word.length > 3 && word.endsWith('es')) return word.slice(0, -2);
    if (word.length > 3 && word.endsWith('ed')) return word.slice(0, -2);
    if (word.length > 2 && word.endsWith('s')) return word.slice(0, -1);
    return word;
}

function tokenize(text) {
    return String(text || '')
        .toLowerCase()
        .replace(/[*_`]/g, ' ')
        .split(/[^a-z0-9$]+/)
        .filter(Boolean);
}

function levenshtein(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
        let prev = row[0];
        row[0] = i;
        for (let j = 1; j <= b.length; j += 1) {
            const temp = row[j];
            row[j] = Math.min(
                row[j] + 1,
                row[j - 1] + 1,
                prev + (a[i - 1] === b[j - 1] ? 0 : 1),
            );
            prev = temp;
        }
    }
    return row[b.length];
}

function textOf(value) {
    return Array.isArray(value) ? value.join(' ') : value || '';
}

// How well one query word matches a list of words: 3 exact, 2 synonym,
// 1.5 prefix (3+ letters), 0.5 typo (5+ letters), 0 none.
function wordScore(queryWord, words, allowTypos) {
    const variants = SYNONYMS.get(queryWord) || new Set([queryWord]);
    const queryStem = stem(queryWord);
    let best = 0;
    for (const word of words) {
        if (word === queryWord || stem(word) === queryStem) return 3;
        if (variants.has(word) || variants.has(stem(word)))
            best = Math.max(best, 2);
        else if (queryWord.length >= 3 && word.startsWith(queryWord))
            best = Math.max(best, 1.5);
        else if (
            allowTypos &&
            queryWord.length >= 5 &&
            word.length >= 4 &&
            levenshtein(queryWord, word) <= 1
        )
            best = Math.max(best, 0.5);
    }
    return best;
}

export function prepareQuery(text) {
    const lower = String(text || '')
        .toLowerCase()
        .trim();
    const words = tokenize(lower).filter((word) => !STOP_WORDS.has(word));
    return {
        phrase: lower,
        words: words.length ? words : tokenize(lower),
    };
}

// Returns a score (0 = no match) for a setting and its child settings.
export function scoreSetting(
    settingName,
    settingDef,
    query,
    allowTypos = false,
) {
    if (!query.words.length) return 1;

    const parts = [
        {
            words: tokenize(textOf(settingDef.label)),
            weight: 10,
            raw: textOf(settingDef.label),
        },
        {
            words: tokenize(textOf(settingDef.description)),
            weight: 3,
            raw: textOf(settingDef.description),
        },
        {
            words: tokenize(settingName.replace(/([a-z])([A-Z])/g, '$1 $2')),
            weight: 4,
            raw: settingName,
        },
    ];
    for (const [childName, child] of Object.entries(
        settingDef.childSettings || {},
    )) {
        if (child?.hidden) continue;
        parts.push(
            {
                words: tokenize(textOf(child.label)),
                weight: 6,
                raw: textOf(child.label),
            },
            {
                words: tokenize(textOf(child.description)),
                weight: 1.5,
                raw: textOf(child.description),
            },
            {
                words: tokenize(childName.replace(/([a-z])([A-Z])/g, '$1 $2')),
                weight: 2,
                raw: childName,
            },
        );
    }

    let total = 0;
    let missed = 0;
    for (const queryWord of query.words) {
        let best = 0;
        for (const part of parts) {
            best = Math.max(
                best,
                wordScore(queryWord, part.words, allowTypos) * part.weight,
            );
        }
        if (best === 0) missed += 1;
        total += best;
    }
    // Every word has to match, except one word in longer searches
    // ("hide ads popup" still finds the ads setting).
    const allowedMisses = query.words.length >= 3 ? 1 : 0;
    // Plain-language searches ("make it faster", "stop scams") point at
    // settings that don't use those words.
    const intent = intentScore(settingName, query.words);
    if (missed > allowedMisses && !intent) return 0;
    if (missed > allowedMisses) total = 0;
    else if (missed) total *= 0.6;
    total += intent * 20;

    // Bonus when the whole phrase appears as typed, most of all in a name.
    if (query.phrase.length >= 3) {
        const pattern = new RegExp(
            `(^|[^a-z0-9])${query.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`,
            'i',
        );
        if (pattern.test(textOf(settingDef.label))) total += 25;
        else if (parts.some((part) => pattern.test(part.raw))) total += 6;
    }
    if (settingName.toLowerCase() === query.phrase) total += 100;
    return total;
}
