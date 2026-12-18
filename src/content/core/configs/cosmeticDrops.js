// Cosmetic drops that the owner can add to the RoFlux Store from the Store tab
// (signed in to RoFlux as the creator account), without the admin key.
// Keep in sync with api/scripts/add-cosmetics.mjs.

export const DROP_BORDER_CATEGORIES = [
    {
        value: 'winter-2026',
        label: 'Winter',
        new: true,
        variants: [
            {
                value: 'border-frostbite',
                label: 'Frostbite',
                description:
                    'Faceted ice ring with crystal shards and twinkling frost.',
                tags: ['Winter', 'Ice'],
                link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-frostbite.webp',
                animated: [
                    {
                        value: 'border-frostbite-animated',
                        label: 'Frostbite (Animated)',
                        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-frostbite-animated.webp',
                    },
                ],
            },
            {
                value: 'border-snowfall',
                label: 'Snowfall',
                description:
                    'Frosted ice ring under a soft, sparkling snow drift, with snow falling at three depths.',
                tags: ['Winter', 'Topper'],
                link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-snowfall.webp',
                animated: [
                    {
                        value: 'border-snowfall-animated',
                        label: 'Snowfall (Animated)',
                        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-snowfall-animated.webp',
                    },
                ],
            },
            {
                value: 'border-holiday-lights',
                label: 'Holiday Lights',
                description:
                    'Pine garland wrapped in chasing lights, with a bow and holly.',
                tags: ['Winter', 'Topper'],
                link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-holiday-lights.webp',
                animated: [
                    {
                        value: 'border-holiday-lights-animated',
                        label: 'Holiday Lights (Animated)',
                        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-holiday-lights-animated.webp',
                    },
                ],
            },
        ],
    },
    {
        value: 'neon-2026',
        label: 'Neon',
        new: true,
        variants: [
            {
                value: 'border-neon-pulse',
                label: 'Neon Pulse',
                description:
                    'Twin glass neon tubes with a heartbeat pulse and HUD ticks.',
                tags: ['Neon', 'Glow'],
                link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-neon-pulse.webp',
                animated: [
                    {
                        value: 'border-neon-pulse-animated',
                        label: 'Neon Pulse (Animated)',
                        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-neon-pulse-animated.webp',
                    },
                ],
            },
            {
                value: 'border-neon-orbit',
                label: 'Neon Orbit',
                description:
                    'Glowing ring with two orbiting comets and a tiny planet.',
                tags: ['Neon', 'Space'],
                link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-neon-orbit.webp',
                animated: [
                    {
                        value: 'border-neon-orbit-animated',
                        label: 'Neon Orbit (Animated)',
                        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-neon-orbit-animated.webp',
                    },
                ],
            },
            {
                value: 'border-aurora',
                label: 'Aurora',
                description:
                    'Northern-lights ribbons on a starry ring, with a crescent moon.',
                tags: ['Neon', 'Night'],
                link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-aurora.webp',
                animated: [
                    {
                        value: 'border-aurora-animated',
                        label: 'Aurora (Animated)',
                        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-aurora-animated.webp',
                    },
                ],
            },
        ],
    },
    {
        value: 'cozy-2026',
        label: 'Cozy',
        new: true,
        variants: [
            {
                value: 'border-cat-midnight',
                label: 'Black Cat Ears',
                description:
                    'Soft black fur ring with pointed cat ears, pink inner ears and a little gold bell. The ears twitch.',
                tags: ['Cozy', 'Cat'],
                link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-cat-midnight.webp',
                animated: [
                    {
                        value: 'border-cat-midnight-animated',
                        label: 'Black Cat Ears (Animated)',
                        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-cat-midnight-animated.webp',
                    },
                ],
            },
            {
                value: 'border-cat-ginger',
                label: 'Ginger Cat Ears',
                description:
                    'Orange tabby fur ring with striped cat ears and a gold bell on a teal bow. The ears twitch.',
                tags: ['Cozy', 'Cat'],
                link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-cat-ginger.webp',
                animated: [
                    {
                        value: 'border-cat-ginger-animated',
                        label: 'Ginger Cat Ears (Animated)',
                        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-cat-ginger-animated.webp',
                    },
                ],
            },
            {
                value: 'border-cat-snow',
                label: 'White Cat Ears',
                description:
                    'Fluffy white fur ring with pink-lined cat ears and a gold bell on a blue bow. The ears twitch.',
                tags: ['Cozy', 'Cat'],
                link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-cat-snow.webp',
                animated: [
                    {
                        value: 'border-cat-snow-animated',
                        label: 'White Cat Ears (Animated)',
                        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-cat-snow-animated.webp',
                    },
                ],
            },
            {
                value: 'border-rain-cloud',
                label: 'Rain Cloud',
                description:
                    'Glassy ring beaded with raindrops under two soft clouds, with falling rain, ripples and a flash of light.',
                tags: ['Cozy', 'Weather'],
                link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-rain-cloud.webp',
                animated: [
                    {
                        value: 'border-rain-cloud-animated',
                        label: 'Rain Cloud (Animated)',
                        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/border-rain-cloud-animated.webp',
                    },
                ],
            },
        ],
    },
];

export const DROP_FRAMES = [
    {
        value: 'frame-frosted-edges',
        label: 'Frosted Edges',
        category: 'Winter',
        description:
            'Icy band with hanging icicles and frost growing from the corners.',
        tags: ['Winter', 'Ice'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-frosted-edges.webp',
        animated: false,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-frosted-edges-animated',
        label: 'Frosted Edges (Animated)',
        category: 'Winter',
        description:
            'Icy band with hanging icicles and frost growing from the corners.',
        tags: ['Winter', 'Ice', 'Animated'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-frosted-edges-animated.webp',
        animated: true,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-snowy-night',
        label: 'Snowy Night',
        category: 'Winter',
        description:
            'Frosted ice band with soft snow drifts on top and bottom and snow falling around the edges.',
        tags: ['Winter', 'Snow'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-snowy-night.webp',
        animated: false,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-snowy-night-animated',
        label: 'Snowy Night (Animated)',
        category: 'Winter',
        description:
            'Frosted ice band with soft snow drifts on top and bottom and snow falling around the edges.',
        tags: ['Winter', 'Snow', 'Animated'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-snowy-night-animated.webp',
        animated: true,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-string-lights',
        label: 'String Lights',
        category: 'Winter',
        description:
            'Pine garland with swags of chasing lights and holly corners.',
        tags: ['Winter', 'Lights'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-string-lights.webp',
        animated: false,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-string-lights-animated',
        label: 'String Lights (Animated)',
        category: 'Winter',
        description:
            'Pine garland with swags of chasing lights and holly corners.',
        tags: ['Winter', 'Lights', 'Animated'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-string-lights-animated.webp',
        animated: true,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-neon-outline',
        label: 'Neon Outline',
        category: 'Neon',
        description:
            'Double neon tubes with corner brackets and a racing light pulse.',
        tags: ['Neon', 'Glow'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-neon-outline.webp',
        animated: false,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-neon-outline-animated',
        label: 'Neon Outline (Animated)',
        category: 'Neon',
        description:
            'Double neon tubes with corner brackets and a racing light pulse.',
        tags: ['Neon', 'Glow', 'Animated'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-neon-outline-animated.webp',
        animated: true,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-neon-circuit',
        label: 'Neon Circuit',
        category: 'Neon',
        description:
            'Circuit-board edges with chips, blinking LEDs and data packets.',
        tags: ['Neon', 'Tech'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-neon-circuit.webp',
        animated: false,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-neon-circuit-animated',
        label: 'Neon Circuit (Animated)',
        category: 'Neon',
        description:
            'Circuit-board edges with chips, blinking LEDs and data packets.',
        tags: ['Neon', 'Tech', 'Animated'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-neon-circuit-animated.webp',
        animated: true,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-aurora-glow',
        label: 'Aurora Glow',
        category: 'Neon',
        description:
            'Waving aurora ribbons, soft light curtains and a shooting star.',
        tags: ['Neon', 'Night'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-aurora-glow.webp',
        animated: false,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-aurora-glow-animated',
        label: 'Aurora Glow (Animated)',
        category: 'Neon',
        description:
            'Waving aurora ribbons, soft light curtains and a shooting star.',
        tags: ['Neon', 'Night', 'Animated'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-aurora-glow-animated.webp',
        animated: true,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-rainy-day',
        label: 'Rainy Day',
        category: 'Cozy',
        description:
            'Glassy band beaded with raindrops, with clouds in the corners, falling rain and ripples along the bottom.',
        tags: ['Cozy', 'Weather'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-rainy-day.webp',
        animated: false,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-rainy-day-animated',
        label: 'Rainy Day (Animated)',
        category: 'Cozy',
        description:
            'Glassy band beaded with raindrops, with clouds in the corners, falling rain and ripples along the bottom.',
        tags: ['Cozy', 'Weather', 'Animated'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-rainy-day-animated.webp',
        animated: true,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-cat-midnight',
        label: 'Peeking Black Cat',
        category: 'Cozy',
        description:
            'Black fur band with a cat peeking over the bottom edge, paws on the frame. It blinks and twitches its ears.',
        tags: ['Cozy', 'Cat'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-cat-midnight.webp',
        animated: false,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-cat-midnight-animated',
        label: 'Peeking Black Cat (Animated)',
        category: 'Cozy',
        description:
            'Black fur band with a cat peeking over the bottom edge, paws on the frame. It blinks and twitches its ears.',
        tags: ['Cozy', 'Cat', 'Animated'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-cat-midnight-animated.webp',
        animated: true,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-cat-ginger',
        label: 'Peeking Ginger Cat',
        category: 'Cozy',
        description:
            'Orange tabby fur band with a cat peeking over the bottom edge, paws on the frame. It blinks and twitches its ears.',
        tags: ['Cozy', 'Cat'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-cat-ginger.webp',
        animated: false,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-cat-ginger-animated',
        label: 'Peeking Ginger Cat (Animated)',
        category: 'Cozy',
        description:
            'Orange tabby fur band with a cat peeking over the bottom edge, paws on the frame. It blinks and twitches its ears.',
        tags: ['Cozy', 'Cat', 'Animated'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-cat-ginger-animated.webp',
        animated: true,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-cat-snow',
        label: 'Peeking White Cat',
        category: 'Cozy',
        description:
            'White fur band with a blue-eyed cat peeking over the bottom edge, paws on the frame. It blinks and twitches its ears.',
        tags: ['Cozy', 'Cat'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-cat-snow.webp',
        animated: false,
        isFree: true,
        isNew: true,
    },
    {
        value: 'frame-cat-snow-animated',
        label: 'Peeking White Cat (Animated)',
        category: 'Cozy',
        description:
            'White fur band with a blue-eyed cat peeking over the bottom edge, paws on the frame. It blinks and twitches its ears.',
        tags: ['Cozy', 'Cat', 'Animated'],
        link: 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/frame-cat-snow-animated.webp',
        animated: true,
        isFree: true,
        isNew: true,
    },
];
