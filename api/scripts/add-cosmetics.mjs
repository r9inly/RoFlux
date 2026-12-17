// Adds the RoFlux Winter + Neon cosmetics drop to your API's store catalog.
// Merges with what is already there (matching entries are updated, nothing is
// removed), so it's safe to run more than once.
//
// Usage (Node 18+):
//   ROFLUX_API=https://roflux-api.darkwintersupport.workers.dev \
//   ADMIN_KEY=your-admin-key \
//   node api/scripts/add-cosmetics.mjs

const API = (process.env.ROFLUX_API || 'https://roflux-api.darkwintersupport.workers.dev').replace(/\/$/, '');
const KEY = process.env.ADMIN_KEY;
if (!KEY) {
    console.error('Set ADMIN_KEY to your RoFlux API admin key.');
    process.exit(1);
}

// Images are served from the public GitHub repo through jsDelivr.
const CDN = 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics';
const img = (name) => `${CDN}/${name}.webp`;

// [slug, name, theme, description, tags]
const BORDERS = [
    ['frostbite', 'Frostbite', 'winter', 'Faceted ice ring with crystal shards and twinkling frost.', ['Winter', 'Ice']],
    ['snowfall', 'Snowfall', 'winter', 'Snow-capped ring with falling flakes and a snowflake charm.', ['Winter', 'Topper']],
    ['holiday-lights', 'Holiday Lights', 'winter', 'Pine garland wrapped in chasing lights, with a bow and holly.', ['Winter', 'Topper']],
    ['neon-pulse', 'Neon Pulse', 'neon', 'Twin glass neon tubes with a heartbeat pulse and HUD ticks.', ['Neon', 'Glow']],
    ['neon-orbit', 'Neon Orbit', 'neon', 'Glowing ring with two orbiting comets and a tiny planet.', ['Neon', 'Space']],
    ['aurora', 'Aurora', 'neon', 'Northern-lights ribbons on a starry ring, with a crescent moon.', ['Neon', 'Night']],
];

const FRAMES = [
    ['frosted-edges', 'Frosted Edges', 'Winter', 'Icy band with hanging icicles and frost growing from the corners.', ['Winter', 'Ice']],
    ['snowy-night', 'Snowy Night', 'Winter', 'Starry night band with snow drifts, falling snow and pine trees.', ['Winter', 'Night']],
    ['string-lights', 'String Lights', 'Winter', 'Pine garland with swags of chasing lights and holly corners.', ['Winter', 'Lights']],
    ['neon-outline', 'Neon Outline', 'Neon', 'Double neon tubes with corner brackets and a racing light pulse.', ['Neon', 'Glow']],
    ['neon-circuit', 'Neon Circuit', 'Neon', 'Circuit-board edges with chips, blinking LEDs and data packets.', ['Neon', 'Tech']],
    ['aurora-glow', 'Aurora Glow', 'Neon', 'Waving aurora ribbons, soft light curtains and a shooting star.', ['Neon', 'Night']],
];

const borderCategories = [
    { value: 'winter-2026', label: 'Winter', new: true, theme: 'winter' },
    { value: 'neon-2026', label: 'Neon', new: true, theme: 'neon' },
].map(({ theme, ...category }) => ({
    ...category,
    variants: BORDERS.filter(([, , t]) => t === theme).map(([slug, label, , description, tags]) => ({
        value: `border-${slug}`,
        label,
        description,
        tags,
        link: img(`border-${slug}`),
        animated: [
            {
                value: `border-${slug}-animated`,
                label: `${label} (Animated)`,
                link: img(`border-${slug}-animated`),
            },
        ],
    })),
}));

const frameEntries = FRAMES.flatMap(([slug, label, category, description, tags]) => [
    { value: `frame-${slug}`, label, category, description, tags, link: img(`frame-${slug}`), animated: false, isFree: true, isNew: true },
    {
        value: `frame-${slug}-animated`,
        label: `${label} (Animated)`,
        category,
        description,
        tags: [...tags, 'Animated'],
        link: img(`frame-${slug}-animated`),
        animated: true,
        isFree: true,
        isNew: true,
    },
]);

async function getDoc(path) {
    const res = await fetch(`${API}${path}`);
    if (!res.ok) return [];
    const data = await res.json().catch(() => []);
    return data;
}

async function putDoc(name, value) {
    const res = await fetch(`${API}/v1/admin/config/${name}`, {
        method: 'PUT',
        headers: { 'X-Admin-Key': KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ value }),
    });
    if (!res.ok) throw new Error(`Saving ${name} failed: HTTP ${res.status} ${await res.text()}`);
}

function mergeByValue(existing, additions) {
    const out = [...existing];
    for (const item of additions) {
        const i = out.findIndex((e) => e?.value === item.value);
        if (i === -1) out.push(item);
        else out[i] = item;
    }
    return out;
}

const currentBorders = await getDoc('/borders/config.json');
const borders = mergeByValue(Array.isArray(currentBorders) ? currentBorders : [], borderCategories);
await putDoc('borders', borders);
console.log(`Borders: ${borders.length} categories saved.`);

const currentFrames = await getDoc('/berts/config.json');
const existingFrames = Array.isArray(currentFrames)
    ? currentFrames
    : currentFrames?.berts || currentFrames?.frames || [];
const frames = mergeByValue(existingFrames, frameEntries);
await putDoc('berts', frames);
console.log(`Frames: ${frames.length} frames saved.`);
console.log('Done. Open the RoFlux Store to see the new drop.');
