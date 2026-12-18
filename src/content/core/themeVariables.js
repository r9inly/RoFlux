export const THEME_VARIABLES_SETTING = 'customThemeVariables';
export const THEME_VARIABLES_ENABLED_SETTING = 'CustomThemeVariablesEnabled';
export const THEME_VARIABLES_MODES = ['dark', 'light'];

export const THEME_VARIABLE_GROUPS = [
    {
        key: 'surfaces',
        label: 'Surfaces',
        tokens: [
            { key: 'surface-0', label: 'Page Background' },
            { key: 'surface-100', label: 'Surface 100' },
            { key: 'surface-200', label: 'Surface 200' },
            { key: 'surface-300', label: 'Surface 300' },
            { key: 'common-navigation-bar', label: 'Navigation Bar' },
            { key: 'over-media-0', label: 'Over Media 0' },
            { key: 'over-media-100', label: 'Over Media 100' },
            { key: 'over-media-200', label: 'Over Media 200' },
            { key: 'over-media-300', label: 'Over Media 300' },
            { key: 'common-backdrop', label: 'Backdrop' },
        ],
    },
    {
        key: 'content',
        label: 'Text',
        tokens: [
            { key: 'content-emphasis', label: 'Emphasis Text' },
            { key: 'content-default', label: 'Default Text' },
            { key: 'content-muted', label: 'Muted Text' },
            { key: 'content-link', label: 'Link Text' },
        ],
    },
    {
        key: 'strokes',
        label: 'Strokes & Shifts',
        tokens: [
            { key: 'stroke-default', label: 'Stroke Default' },
            { key: 'stroke-emphasis', label: 'Stroke Emphasis' },
            { key: 'stroke-muted', label: 'Stroke Muted' },
            { key: 'common-heavy-divider', label: 'Heavy Divider' },
            { key: 'shift-100', label: 'Shift 100' },
            { key: 'shift-200', label: 'Shift 200' },
            { key: 'shift-300', label: 'Shift 300' },
            { key: 'shift-400', label: 'Shift 400' },
        ],
    },
    {
        key: 'system',
        label: 'System',
        tokens: [
            { key: 'system-emphasis', label: 'Emphasis' },
            { key: 'system-contrast', label: 'Contrast' },
            { key: 'system-alert', label: 'Alert' },
            { key: 'system-success', label: 'Success' },
            { key: 'system-warning', label: 'Warning' },
            { key: 'system-neutral', label: 'Neutral' },
        ],
    },
    {
        key: 'actions',
        label: 'Buttons',
        tokens: [
            { key: 'action-emphasis-background', label: 'Primary Background' },
            { key: 'action-emphasis-foreground', label: 'Primary Text' },
            { key: 'action-standard-background', label: 'Standard Background' },
            { key: 'action-standard-foreground', label: 'Standard Text' },
            {
                key: 'action-soft-emphasis-background',
                label: 'Soft Background',
            },
            { key: 'action-soft-emphasis-foreground', label: 'Soft Text' },
            { key: 'action-subtle-border', label: 'Subtle Border' },
            { key: 'action-alert-foreground', label: 'Alert Text' },
            {
                key: 'action-over-media-background',
                label: 'Over Media Background',
            },
            { key: 'action-over-media-foreground', label: 'Over Media Text' },
        ],
    },
];

export const THEME_VARIABLE_KEYS = THEME_VARIABLE_GROUPS.flatMap((group) =>
    group.tokens.map((token) => token.key),
);
const THEME_VARIABLE_KEY_SET = new Set(THEME_VARIABLE_KEYS);

const PRESET_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_PRESET_LENGTH = 40;
const RESERVED_PRESETS = new Set(['default', 'dark', 'light']);

function isValidPreset(preset) {
    return (
        typeof preset === 'string' &&
        preset.length <= MAX_PRESET_LENGTH &&
        PRESET_PATTERN.test(preset) &&
        !RESERVED_PRESETS.has(preset)
    );
}

export function getPresetClasses(preset) {
    return isValidPreset(preset) ? [`theme-${preset}`, `${preset}-theme`] : [];
}

export const DEFAULT_THEME_VARIABLES = Object.freeze({
    preset: '',
    themeId: '',
    dark: Object.freeze({}),
    light: Object.freeze({}),
});

const HEXA_COLOR_PATTERN = /^#[0-9a-f]{8}$/i;
const THEME_ID_PATTERN = /^[a-z0-9-]{1,40}$/;

function sanitizeModeValues(values) {
    const result = {};
    if (!values || typeof values !== 'object') return result;
    for (const [key, value] of Object.entries(values)) {
        if (!THEME_VARIABLE_KEY_SET.has(key)) continue;
        if (typeof value !== 'string' || !HEXA_COLOR_PATTERN.test(value))
            continue;
        result[key] = value.toLowerCase();
    }
    return result;
}

export function sanitizeThemeVariables(value) {
    const config = value && typeof value === 'object' ? value : {};
    return {
        preset: isValidPreset(config.preset) ? config.preset : '',
        themeId:
            typeof config.themeId === 'string' &&
            THEME_ID_PATTERN.test(config.themeId)
                ? config.themeId
                : '',
        dark: sanitizeModeValues(config.dark),
        light: sanitizeModeValues(config.light),
    };
}

export function getThemeLook(value) {
    const { preset, dark, light } = sanitizeThemeVariables(value);
    return { preset, dark, light };
}

export function isThemeEmpty(value) {
    const look = getThemeLook(value);
    return (
        !look.preset &&
        THEME_VARIABLES_MODES.every((mode) => !Object.keys(look[mode]).length)
    );
}

export function themeLooksMatch(left, right) {
    const a = getThemeLook(left);
    const b = getThemeLook(right);
    if (a.preset !== b.preset) return false;
    return THEME_VARIABLES_MODES.every((mode) => {
        const keys = Object.keys(a[mode]);
        return (
            keys.length === Object.keys(b[mode]).length &&
            keys.every((key) => a[mode][key] === b[mode][key])
        );
    });
}

export const BUILT_IN_THEMES = [
    {
        id: 'builtin-very-dark',
        nameKey: 'veryDark',
        name: 'Very Dark',
        theme: getThemeLook({
            dark: {
                'surface-0': '#000000ff',
                'surface-100': '#000000ff',
                'surface-200': '#000000ff',
                'surface-300': '#131316ff',
            },
        }),
    },
];

// RoFlux look presets: complete recolours of Roblox, used by the
// "Look Preset" setting and listed as built-in themes in the editor.
// Each palette is applied to both Roblox's dark and light mode.
function lookPalette(p) {
    const c = (hex) => `${hex}ff`;
    const values = {
        'surface-0': c(p.bg),
        'surface-100': c(p.s1),
        'surface-200': c(p.s2),
        'surface-300': c(p.s3),
        'common-navigation-bar': c(p.nav),
        'content-emphasis': c(p.text),
        'content-default': c(p.body),
        'content-muted': c(p.muted),
        'content-link': c(p.link),
        'stroke-default': c(p.stroke),
        'stroke-muted': c(p.stroke),
        'stroke-emphasis': c(p.muted),
        'common-heavy-divider': c(p.stroke),
        'action-emphasis-background': c(p.accent),
        'action-emphasis-foreground': c(p.onAccent),
        'action-standard-background': c(p.s3),
        'action-standard-foreground': c(p.text),
        'action-soft-emphasis-background': `${p.accent}2e`,
        'action-soft-emphasis-foreground': c(
            p.tone === 'light' ? p.text : p.accent,
        ),
        'action-subtle-border': c(p.stroke),
        'system-emphasis': c(p.accent),
        'system-contrast': c(p.text),
        'common-backdrop': `${p.bg}b8`,
        // Hover / pressed shades: the text color at low strength.
        'shift-100': `${p.text}0f`,
        'shift-200': `${p.text}1a`,
        'shift-300': `${p.text}26`,
        'shift-400': `${p.text}33`,
    };
    return getThemeLook({ dark: values, light: values });
}

export const LOOK_PRESETS = [
    {
        id: 'frost',
        name: 'Frost',
        tone: 'dark',
        palette: {
            bg: '#0d1322',
            s1: '#141c31',
            s2: '#1b2540',
            s3: '#243050',
            nav: '#10182b',
            text: '#eaf1ff',
            body: '#c9d3ea',
            muted: '#8e9aba',
            link: '#8fd3ff',
            stroke: '#2a3556',
            accent: '#6cf0c2',
            onAccent: '#07101f',
        },
    },
    {
        id: 'midnight',
        name: 'Midnight',
        tone: 'dark',
        palette: {
            bg: '#000000',
            s1: '#08080a',
            s2: '#111114',
            s3: '#1b1b20',
            nav: '#000000',
            text: '#ffffff',
            body: '#d9dbe3',
            muted: '#8a8d99',
            link: '#7aa2ff',
            stroke: '#24252c',
            accent: '#7aa2ff',
            onAccent: '#00081a',
        },
    },
    {
        id: 'aurora',
        name: 'Aurora',
        tone: 'dark',
        palette: {
            bg: '#0b1416',
            s1: '#102024',
            s2: '#16302f',
            s3: '#1e3d3b',
            nav: '#0a1214',
            text: '#e8fff7',
            body: '#bfe3d8',
            muted: '#7fa89b',
            link: '#6cf0c2',
            stroke: '#24433f',
            accent: '#6cf0c2',
            onAccent: '#04140f',
        },
    },
    {
        id: 'neon-night',
        name: 'Neon Night',
        tone: 'dark',
        palette: {
            bg: '#0d0816',
            s1: '#160f24',
            s2: '#1f1533',
            s3: '#2a1d45',
            nav: '#0b0613',
            text: '#fdf0ff',
            body: '#e0c9f0',
            muted: '#a58bbd',
            link: '#ff6be6',
            stroke: '#3a2858',
            accent: '#ff3fd8',
            onAccent: '#14001a',
        },
    },
    {
        id: 'ember',
        name: 'Ember',
        tone: 'dark',
        palette: {
            bg: '#15100e',
            s1: '#1f1714',
            s2: '#2a1f1a',
            s3: '#362821',
            nav: '#120d0b',
            text: '#fff3ea',
            body: '#ead3c4',
            muted: '#b0968a',
            link: '#ffb36b',
            stroke: '#3d2d25',
            accent: '#ff8a3d',
            onAccent: '#1a0a00',
        },
    },
    {
        id: 'forest',
        name: 'Forest',
        tone: 'dark',
        palette: {
            bg: '#0d1410',
            s1: '#132019',
            s2: '#1a2b21',
            s3: '#22372a',
            nav: '#0b110d',
            text: '#effbef',
            body: '#cde3cf',
            muted: '#8eaa93',
            link: '#8be59a',
            stroke: '#2a3f30',
            accent: '#5fd68a',
            onAccent: '#04140a',
        },
    },
    {
        id: 'cloud',
        name: 'Cloud',
        tone: 'light',
        palette: {
            bg: '#e6edf8',
            s1: '#f7faff',
            s2: '#edf2fb',
            s3: '#dbe4f3',
            nav: '#f7faff',
            text: '#0d1a33',
            body: '#26344f',
            muted: '#56658a',
            link: '#1d5fe0',
            stroke: '#c9d5ea',
            accent: '#1d5fe0',
            onAccent: '#ffffff',
        },
    },
    {
        id: 'sakura',
        name: 'Sakura',
        tone: 'light',
        palette: {
            bg: '#fff5f8',
            s1: '#ffffff',
            s2: '#ffeef3',
            s3: '#ffe0ea',
            nav: '#ffffff',
            text: '#2b1420',
            body: '#4a2b38',
            muted: '#8a6574',
            link: '#d6336c',
            stroke: '#f5cfdc',
            accent: '#e64980',
            onAccent: '#ffffff',
        },
    },
].map((preset) => ({
    ...preset,
    theme: lookPalette({ ...preset.palette, tone: preset.tone }),
}));

export function getLookPreset(id) {
    return LOOK_PRESETS.find((preset) => preset.id === id) || null;
}

BUILT_IN_THEMES.push(
    ...LOOK_PRESETS.map((preset) => ({
        id: `builtin-${preset.id}`,
        name: preset.name,
        theme: preset.theme,
    })),
);

export function hexaToRgba(hexa) {
    const r = parseInt(hexa.slice(1, 3), 16);
    const g = parseInt(hexa.slice(3, 5), 16);
    const b = parseInt(hexa.slice(5, 7), 16);
    const a = Math.round((parseInt(hexa.slice(7, 9), 16) / 255) * 1000) / 1000;
    return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function getThemeVariableEntries(config) {
    const sanitized = sanitizeThemeVariables(config);
    return THEME_VARIABLES_MODES.flatMap((mode) =>
        Object.entries(sanitized[mode]).map(([key, value]) => ({
            token: `${mode}-${key}`,
            value: hexaToRgba(value),
        })),
    );
}

export const THEME_VARIABLE_SAVED_SETTING = 'customThemeVariableSaved';
export const MAX_SAVED_THEMES = 25;
export const MAX_THEME_NAME_LENGTH = 32;
export const THEME_EXPORT_TYPE = 'roflux-theme';
export const THEME_EXPORT_VERSION = 1;
const SAVED_THEME_ID_PATTERN = /^[a-z0-9]{1,32}$/;

export function sanitizeThemeName(name, fallback = '') {
    if (typeof name !== 'string') return fallback;
    const cleaned = [...name]
        .filter(
            (char) =>
                char >= ' ' &&
                char !== '\u007f' &&
                char !== '<' &&
                char !== '>',
        )
        .join('')
        .trim()
        .slice(0, MAX_THEME_NAME_LENGTH);
    return cleaned || fallback;
}

export function createThemeId() {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function sanitizeSavedThemes(value) {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const result = [];
    for (const entry of value) {
        if (!entry || typeof entry !== 'object') continue;
        const id =
            typeof entry.id === 'string' &&
            SAVED_THEME_ID_PATTERN.test(entry.id)
                ? entry.id
                : createThemeId();
        const name = sanitizeThemeName(entry.name);
        if (!name || seen.has(id)) continue;
        seen.add(id);
        result.push({ id, name, theme: getThemeLook(entry.theme) });
        if (result.length >= MAX_SAVED_THEMES) break;
    }
    return result;
}

export function createThemeExport(name, config) {
    return {
        type: THEME_EXPORT_TYPE,
        version: THEME_EXPORT_VERSION,
        name: sanitizeThemeName(name),
        ...getThemeLook(config),
    };
}

export function parseThemeExport(data, fallbackName = '') {
    if (!data || typeof data !== 'object' || data.type !== THEME_EXPORT_TYPE)
        return null;
    return {
        name: sanitizeThemeName(data.name, fallbackName),
        theme: getThemeLook(data),
    };
}
