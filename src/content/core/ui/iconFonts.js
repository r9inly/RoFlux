import { callRobloxApi } from '../api.js';
import { getWebClientBaseUrl } from '../utils/webClientVersion.js';

const STRICT_CSP_HOSTS = new Set(['create.roblox.com']);

const BUILDER_ICONS_MANIFEST_PATH =
    '/ExtraContent/LuaPackages/Packages/_Index/BuilderIcons/BuilderIcons/BuilderIcons.json';

const BUILDER_ICON_FONTS = {
    Regular: { family: 'Builder Icons Outlined', file: 'BuilderIcons-Regular' },
    Bold: { family: 'Builder Icons Filled', file: 'BuilderIcons-Filled' },
};

const RBXASSET_FONT_REGEX =
    /^rbxasset:\/\/((?:[\w-]+\/)*[\w.-]+\.(?:ttf|otf))$/;

const ROFLUX_FONTS = [];

const MATERIAL_ICONS_CSS =
    'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,300..600,0..1,-25..0&family=Material+Icons+Outlined&family=Material+Icons&display=block';

const FONT_FACE_REGEX = /@font-face\s*\{[^}]*\}/gi;

let loaded = false;
let builderIconsLoaded = false;

async function readBuffer(response) {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.arrayBuffer();
}

function fetchRofluxFont(endpoint) {
    return callRobloxApi({
        isRofluxApi: true,
        subdomain: 'www',
        endpoint,
        method: 'GET',
        credentials: 'omit',
    }).then(readBuffer);
}

// Public Roblox CDN files are fetched directly: callRobloxApi adds Roblox
// auth headers when signed in, which the CDN rejects.
function fetchRbxcdnFont(fullUrl) {
    return fetch(fullUrl, { credentials: 'omit' }).then(readBuffer); // Verified
}

function fetchExternalFont(url) {
    return fetch(url, { credentials: 'omit' }).then(readBuffer); // Verified
}

async function addFont(family, loadBuffer, descriptors = {}) {
    try {
        const face = new FontFace(family, await loadBuffer(), descriptors);
        await face.load();
        document.fonts.add(face);
        return true;
    } catch (error) {
        console.warn('RoFlux: Failed to load icon font', family, error);
        return false;
    }
}

async function getBuilderIconFontUrls() {
    const baseUrl = await getWebClientBaseUrl();
    const response = await fetch(`${baseUrl}${BUILDER_ICONS_MANIFEST_PATH}`, {
        credentials: 'omit',
    }); // Verified
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const manifest = await response.json();

    const urls = new Map();
    for (const face of Array.isArray(manifest?.faces) ? manifest.faces : []) {
        const path = RBXASSET_FONT_REGEX.exec(face?.assetId)?.[1];
        if (typeof face?.name === 'string' && path) {
            urls.set(face.name, `${baseUrl}/ExtraContent/${path}`);
        }
    }
    return urls;
}

function loadBuilderIconFont({ family }, url) {
    // No mirror: the Roblox CDN is the only source for Builder Icons.
    return !!url && addFont(family, () => fetchRbxcdnFont(url));
}

export async function loadBuilderIcons() {
    if (builderIconsLoaded) return;
    builderIconsLoaded = true;

    let urls = new Map();
    try {
        urls = await getBuilderIconFontUrls();
    } catch (error) {
        console.warn('RoFlux: Failed to get the Builder Icons fonts', error);
    }

    const results = await Promise.all(
        Object.entries(BUILDER_ICON_FONTS).map(([faceName, font]) =>
            loadBuilderIconFont(font, urls.get(faceName)),
        ),
    );

    // Let a later page load try again instead of staying broken.
    if (!results.every(Boolean)) builderIconsLoaded = false;
}

function getDescriptor(block, name) {
    return block
        .match(new RegExp(`(?:^|[{;\\s])${name}\\s*:\\s*([^;}]+)`, 'i'))?.[1]
        ?.trim()
        .replace(/^['"]|['"]$/g, '');
}

async function addMaterialIcons() {
    let css;
    try {
        const response = await fetch(MATERIAL_ICONS_CSS, {
            credentials: 'omit',
        }); // Verified
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        css = await response.text();
    } catch (error) {
        console.warn('RoFlux: Failed to load Material Icons', error);
        return;
    }

    await Promise.all(
        (css.match(FONT_FACE_REGEX) || []).map((block) => {
            const family = getDescriptor(block, 'font-family');
            const url = block.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/i)?.[1];
            if (!family || !url) return null;

            const descriptors = {};
            const weight = getDescriptor(block, 'font-weight');
            const style = getDescriptor(block, 'font-style');
            if (weight) descriptors.weight = weight;
            if (style) descriptors.style = style;
            return addFont(family, () => fetchExternalFont(url), descriptors);
        }),
    );
}

function loadIconFonts() {
    if (loaded) return;
    loaded = true;
    for (const { family, endpoint } of ROFLUX_FONTS) {
        addFont(family, () => fetchRofluxFont(endpoint));
    }
    addMaterialIcons();
}

export function loadIconFontsForStrictCsp() {
    if (STRICT_CSP_HOSTS.has(window.location.hostname)) {
        loadIconFonts();
        return;
    }

    document.addEventListener('securitypolicyviolation', (event) => {
        if (event.effectiveDirective === 'font-src') loadIconFonts();
    });
}
