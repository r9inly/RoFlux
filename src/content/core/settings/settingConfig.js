import {
    DEVEX_PAYOUT_METHOD_OPTIONS,
    ROBUX_FIAT_ESTIMATE_DEFAULT_GRADIENT,
    TRANSACTION_FIAT_CURRENCY_OPTIONS,
    TRANSACTION_FIAT_RATE_OPTIONS,
} from '../transactions/fiatConfig.js';
import { DEFAULT_BACKGROUND_IMAGE } from '../backgroundImage.js';
import { DEFAULT_THEME_VARIABLES } from '../themeVariables.js';
import { getTranslationProgress } from '../locale/translationProgress.js';

function languageLabel(label, language) {
    const progress = getTranslationProgress(language);
    return progress === null ? label : `${label} (${progress}%)`;
}

// Settings config (not developer settings)

export const SETTINGS_CONFIG = {
    RoFlux: {
        title: 'RoFlux',
        hidden: true,
        settings: {
            rofluxLanguage: {
                label: 'RoFlux Language',
                description: [
                    'Choose which language RoFlux uses, separate from your Roblox language.',
                    // it works on the setting page only once it figures out the language from other pages' URLs
                    '**Good to know:** The page reloads to apply it, and the settings page may not switch right away. Translations come from the community, so some text may still be in English or slightly off.',
                ],
                type: 'select',
                options: [
                    {
                        label: languageLabel('English', 'en'),
                        value: 'en',
                    },
                    {
                        label: languageLabel('Russian (Русский)', 'ru'),
                        value: 'ru',
                    },
                    {
                        label: languageLabel('German (Deutsch)', 'de'),
                        value: 'de',
                    },
                    {
                        label: languageLabel(
                            'Brazilian Portuguese (Português (Brasil))',
                            'pt',
                        ),
                        value: 'pt',
                    },
                    {
                        label: languageLabel('French (Français)', 'fr'),
                        value: 'fr',
                    },
                    {
                        label: languageLabel('Polish (Polski)', 'pl'),
                        value: 'pl',
                    },
                    {
                        label: languageLabel('Romanian (Română)', 'ro'),
                        value: 'ro',
                    },
                    {
                        label: languageLabel(
                            'Indonesian (Bahasa Indonesia)',
                            'id',
                        ),
                        value: 'id',
                    },
                    {
                        label: languageLabel('Spanish (Español)', 'es'),
                        value: 'es',
                    },
                    {
                        label: languageLabel('French (Français)', 'fr'),
                        value: 'fr',
                    },

                    {
                        label: languageLabel(
                            'Traditional Chinese (繁體中文)',
                            'zh_TW',
                        ),
                        value: 'zh_TW',
                    },
                    {
                        label: languageLabel(
                            'Simplified Chinese (简体中文)',
                            'zh_CN',
                        ),
                        value: 'zh_CN',
                    },
                    {
                        label: languageLabel('Arabic (عربي)', 'ar'),
                        value: 'ar',
                    },
                    {
                        label: languageLabel('Vietnamese (Tiếng Việt)', 'vi'),
                        value: 'vi',
                    },
                    { label: 'Automatic', value: 'auto' },
                ],
                default: 'en',
            },
            rofluxVersion: {
                label: `RoFlux Version: v${chrome.runtime.getManifest().version}`,
                type: 'yay',
                hideContributors: true,
            },
        },
    },
    Marketplace: {
        title: 'Marketplace',
        settings: {
            betterGraphsEnabled: {
                label: 'Show a Better Price Chart for Limiteds',
                description: [
                    'Replaces the price chart on limited items with one combined RAP and sales volume graph, with full history.',
                    '**Good to know:** Click a series in the legend to hide or show it.',
                ],
                type: 'checkbox',
                default: false,
            },
            SaveLotsRobuxEnabledv1: {
                label: 'Get 10–40% Robux Back on Purchases',
                description: [
                    'Adds a **Save X Robux** button when buying items, which buys through your own experience so you get part of the price back.',
                    '**Good to know:** You need a community (group) for this to work. The first time you press the button, RoFlux sets up the experience it needs for you.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    RobuxPlaceId: {
                        label: 'Place Used for Robux Back',
                        description: [
                            'The place RoFlux buys through to get your Robux back. It\'s filled in automatically the first time you use the feature.',
                            '**Don\'t change this unless you know what you\'re doing.**',
                        ],
                        type: 'input',
                        default: null,
                        placeholder: 'Enter Place ID here...',
                    },
                    configureGame: {
                        label: 'Set Up the Robux Back Experience',
                        description:
                            [
                            'Opens the setup for the experience used by Robux back, without having to start a purchase first.',
                        ],
                        type: 'button',
                        buttonText: 'Open Setup',
                        event: 'roflux:open40methodSetup',
                    },
                    fortyMethodIndicatorEnabled: {
                        label: 'Mark Items That Support Robux Back',
                        description: [
                            'Shows a small marker on item thumbnails that can be bought with Robux back.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    useSoberSupportDeeplinks: {
                        label: 'Use Roblox Deeplinks (for Sober Users)',
                        description:
                            [
                            'Opens the Robux back experience through Roblox deeplinks instead of the usual launcher.',
                            '**Good to know:** This is less reliable. Only turn it on if you play through Sober on Linux.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            hiddenCatalogEnabled: {
                label: 'View Hidden and Moderated Items',
                description: [
                    'Rebuilds the item page for avatar items and bundles the Marketplace hides, like archived, unreleased or moderated items.',
                    'Open them at **/hidden-catalog/ITEM_ID** and **/hidden-bundles/BUNDLE_ID**. Opening a hidden item or bundle takes you there automatically.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    hiddenCatalogDetectionFallbackEnabled: {
                        label: 'Use Extra Checks to Detect Hidden Items',
                        description: [
                            'Double-checks whether an item is hidden or moderated when you open its link directly.',
                            '**Good to know:** Without this, some hidden item links may show Roblox\'s error page instead.',
                        ],
                        type: 'checkbox',
                        default: false,
                        requiredPermissions: ['webRequest'],
                    },
                },
            },
            marketplace3DRenderEnabledV2: {
                label: 'Show Items in 3D on Your Avatar',
                description: [
                    'Adds a try-on preview when you hover over items, and a detailed 3D viewer on item pages.',
                    'This feature was made possible because of {{[RoAvatar](https://github.com/steinann/RoAvatar) githubLink}} ❤️',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    marketplace3DRenderHoverPreviewDisabled: {
                        label: 'Turn Off the Hover Try-On Preview',
                        description:
                            [
                            'Stops the 3D try-on preview from appearing when you hover over Marketplace items. The 3D viewer on item pages still works.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    marketplace3DPostProcessing: {
                        label: 'Use High-Quality 3D Effects',
                        description:
                            [
                            'Adds effects like bloom and soft shadows to the 3D viewer.',
                            '**Good to know:** This needs a powerful device. Turn it off if the viewer feels slow.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            EnableRobuxAfterPurchase: {
                label: 'Show Your Balance After Purchase',
                description:
                    [
                    'Brings back the "Your balance after this transaction will be X" line in Roblox\'s purchase window.',
                ],
                type: 'checkbox',
                default: true,
            },
            recentlyViewedEnabled: {
                label: 'Show Recently Viewed Items',
                description: [
                    'Adds a Recently Viewed row at the top of the Marketplace with the items and bundles you opened last.',
                    '**Good to know:** You can remove items one by one or clear them all. Your history is only stored on this device.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_recently_viewed',
                childSettings: {
                    recentlyViewedPriceChanges: {
                        label: 'Show Price Changes Since You Viewed',
                        description:
                            [
                            'Marks recently viewed items that got cheaper, more expensive, went off sale or came back on sale.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            heroUnitsEnabled: {
                label: 'Show Featured Collections on the Marketplace',
                description:
                    [
                    'Adds Roblox\'s featured banners, like seasonal item collections, to the top of the Marketplace, with when each one ends.',
                ],
                type: 'checkbox',
                default: true,
            },

            bonusItemEnabled: {
                label: 'Choose a Bonus Item When Buying Robux',
                description:
                    [
                    'Lets you pick a bonus item on eligible Robux purchases of 2,000 Robux or more.',
                ],
                type: 'checkbox',
                default: false,
                beta: 'Currently missing gamepasses.',
                locked: 'Roblox patched this.',
                isPermanent: true,
            },
            EnableItemDependencies: {
                label: 'Show an Item\'s Files (Mesh, Texture and More)',
                description: [
                    'Lists the assets an item is built from, like its mesh and texture, so you can view them.',
                ],
                type: 'checkbox',
                default: true,
            },
            friendOwnershipEnabled: {
                label: 'Show Friends Who Own an Item',
                description: [
                    'Shows which of your friends own the item you\'re looking at.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    friendOwnershipOwnedSince: {
                        label: 'Show When Each Friend Got It',
                        description:
                            [
                            'Adds the date each friend got the item under their name.',
                            '**Good to know:** Dates only load for friends who are visible in the list.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            priceFloorEnabled: {
                label: 'Show the Price Floor',
                description:
                    [
                    'Shows the lowest price Roblox allows for the item, and whether it\'s being sold at or above that floor.',
                ],
                type: 'checkbox',
                default: false,
                locked: 'Pain to maintain due to how Roblox updates the API this uses. They update it without any backwards compatibility in mind.',
                isPermanent: true,
            },
            ParentItemsEnabled: {
                label: 'Show Which Bundle an Item Is From',
                description:
                    [
                    'On items that are part of a bundle, shows which bundle they come from.',
                ],
                type: 'checkbox',
                default: true,
            },
            PreviousPriceEnabled: {
                label: 'Show Price Before Offsale',
                description:
                    [
                    'Shows what an offsale item cost before it went offsale and when it was last on sale, on item cards and item pages.',
                ],
                type: 'checkbox',
                default: true,
            },

            lastEquippedEnabled: {
                label: 'Show When You Last Wore an Item',
                description:
                    [
                    'Shows on item pages when you last equipped the item.',
                ],
                type: 'checkbox',
                default: true,
            },
            ownedSinceEnabled: {
                label: 'Show When You Got an Item',
                description:
                    [
                    'Makes the "Item Owned" label on item pages clickable to show when you got the item.',
                ],
                type: 'checkbox',
                default: true,
            },
            improvedAttributesEnabled: {
                label: 'Show More Item Details',
                description: [
                    'Adds extra details to item pages, like whether an item has particles, scripts, sounds, lights or fire, or can\'t be sold in experiences.',
                    'This feature was made possible because of {{[RoAvatar](https://github.com/steinann/RoAvatar) githubLink}} ❤️',
                ],
                type: 'checkbox',
                default: true,
            },
            ownedItemPriceEnabled: {
                label: 'Show Price on Items You Own',
                description:
                    [
                    'Keeps showing an item\'s price on its page even after you own it.',
                ],
                type: 'checkbox',
                default: true,
            },
            priceWatchButtonEnabled: {
                label: 'Watch Price Button',
                description: [
                    'Adds a Watch Price button under the price on item and bundle pages.',
                    '**Good to know:** Watched items are checked every 5 minutes. To get an alert when the price drops, turn on Browser Notifications and Price Drops in the Notifications section.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: ['roflux_price_watch'],
            },
            itemTradingEnabled: {
                label: 'Show Trading Values on Item Pages',
                description: [
                    'Shows Rolimons value, demand, trend, rare and projected status, and more on item pages.',
                ],
                type: 'checkbox',
                default: true,
            },
        },
    },
    Games: {
        title: 'Experiences',
        settings: {
            blockGamesEnabled: {
                label: 'Block Experiences',
                description: [
                    'Adds a Block button to experience pages. Blocked experiences disappear from Home, Charts, search, recommendations and the sidebar, and never show up for you again.',
                    'Your blocked list is below. Unblock any of them to bring them back.',
                    '**Good to know:** Blocking only hides the experience for you, on this browser. It doesn\'t report it or tell anyone.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: ['roflux_blocked_games'],
                childSettings: {
                    blockGamesCardButton: {
                        label: 'Block Button on Game Cards',
                        description: [
                            'Shows a small block button on game cards when you hover over them, so you can block without opening the experience. You get an Undo button right after.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            gameLiveStatsEnabled: {
                label: 'Show Live Stats on Experience Pages',
                description: [
                    'Adds a Live Stats card under an experience\'s details: players right now (updated every minute), like ratio, favorites, visits per day and when it was last updated.',
                    '**Good to know:** The player graph is built from readings RoFlux saves each time you open the experience, so it fills in the more you visit. Nothing is sent to RoFlux\'s servers.',
                ],
                type: 'checkbox',
                default: true,
            },
            gameBookmarksEnabled: {
                label: 'Bookmark Experiences',
                description: [
                    'Save experiences into your own bookmark categories and find them again on Home.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_game_bookmarks',
                childSettings: {
                    gameBookmarksCardButtonsEnabled: {
                        label: 'Show Bookmark Button on Experience Cards',
                        description: [
                            'Shows a Bookmark button when you hover over experience cards.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            PreferredRegionEnabled: {
                usesRofluxApi: true,
                label: 'Play in Your Preferred Region',
                description: [
                    'Adds a play button that joins a server in the region you pick, hopping servers automatically until it finds one.',
                    '**Good to know:** With Quick Play turned on, you also get a preferred region button in Quick Play.',
                ],
                type: 'checkbox',
                default: true,

                childSettings: {
                    robloxPreferredRegion: {
                        label: 'Your Preferred Region',
                        description: [
                            'The region the preferred region button joins.',
                            '**Automatic** tries to find the region closest to you.',
                        ],
                        type: 'select',
                        options: 'REGIONS',
                        showFlags: true,
                        default: 'AUTO',
                    },
                    preferredRegionUseRobloxLatencyv1: {
                        label: 'Prefer the Fullest Nearby Servers (Automatic Mode)',
                        description: [
                            'In Automatic mode, joins the servers closest to you that have the most players.',
                            '**Good to know:** This can pick the wrong region if you use a VPN.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    preferredRegionLocalSearchEnabled: {
                        label: 'Search Servers on Your Device Instead',
                        description: [
                            'Looks through Roblox\'s servers on your own device instead of asking RoFlux which servers are in your region.',
                            '**This isn\'t recommended for most people, as it\'s much slower.**',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            hidePlayInBrowserEnabled: {
                label: 'Hide the Play in Browser Button',
                description: [
                    'Hides the "Play in browser" button and its beta notice on experience pages.',
                ],
                type: 'checkbox',
                default: false,
            },
            QuickPlayEnable: {
                label: 'Add Quick Play to Experience Cards',
                description: [
                    'Adds a Quick Play button so you can join an experience without opening its page, styled like the one in the Roblox app.',
                    '**Good to know:** With Play in Your Preferred Region turned on, Quick Play also gets a preferred region button.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    privateservers: {
                        label: 'Show Private Servers in Quick Play',
                        description: [
                            'Adds a button to Quick Play for browsing and joining your private servers.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    PaidAccessPriceBadgeEnabled: {
                        label: 'Show the Price of Paid Experiences',
                        description: [
                            'Shows a small price tag in Quick Play on experiences that cost Robux to join.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    playbuttonpreferredregionenabled: {
                        usesRofluxApi: true,
                        label: 'Make Quick Play\'s Play Button Join Your Region',
                        description: [
                            'Makes the regular Play button in Quick Play join servers closest to you instead of a random region.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            wideGameTileStatsEnabled: {
                label: 'Show Player Counts on Wide Experience Tiles',
                description: [
                    'Shows how many people are playing next to the rating on wide experience tiles.',
                ],
                type: 'checkbox',
                default: true,
            },
            whatamIJoiningEnabled: {
                usesRofluxApi: true,
                label: 'Show Server Info When Joining',
                description: [
                    'While you join an experience, shows the server ID, region, whether it\'s a private server and more.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    AlwaysGetInfo: {
                        label: 'Always Look Up Server Info',
                        description: [
                            'Tries to get server info even when RoFlux has no data for that server yet.',
                            '**Good to know:** There\'s a very small chance the info is wrong.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    closeUiByClickingTheBackground: {
                        label: 'Close Server Info by Clicking Outside',
                        description:
                            [
                            'Lets you close the server info window by clicking the background.',
                            '**Good to know:** Leave this off if you keep closing it by accident while reading.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            EnableImprovedEvents: {
                label: 'Show Past Events and Event Counts',
                description:
                    [
                    'Lets you see an experience\'s past events and how many people are going to upcoming ones.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    eventsTabEnabled: {
                        label: 'Give Events Their Own Tab',
                        description:
                            [
                            'Moves an experience\'s events out of About and into their own tab.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            EnableGameTrailer: {
                label: 'Better Experience Trailers',
                description: [
                    'Shows trailers that aren\'t on YouTube in RoFlux\'s own player instead of Roblox\'s.',
                    'It adds full screen, autoplay controls, video length, playback speed and picture-in-picture.',
                ],
                type: 'checkbox',
                default: false,
                locked: 'This feature broke, and Roblox made its own version.',
                isPermanent: true,
                childSettings: {
                    Enableautoplay: {
                        label: 'Play Trailers Automatically',
                        description: [
                            'Starts the trailer as soon as you open the experience page.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            EnableDevProducts: {
                label: 'Show Developer Products in the Store',
                description:
                    [
                    'Lists an experience\'s developer products right on its Store tab.',
                ],
                type: 'checkbox',
                default: true,
            },
            storeSaleFilterEnabled: {
                label: 'Filter the Store by Sale Status',
                description:
                    [
                    'Adds a filter to an experience\'s Store tab to show passes and developer products that are on sale, off sale, or all of them.',
                ],
                type: 'checkbox',
                default: true,
            },
            shopWidgetsEnabled: {
                label: 'Show the In-Game Shop on the Website',
                description:
                    [
                    'Adds a Shop tab to the experience\'s Store page, showing the in-game shop on the website.',
                ],
                type: 'checkbox',
                default: true,
            },
            shopOffersEnabled: {
                label: 'Show In-Game Discounts',
                description: [
                    'Shows Roblox\'s active discounts for in-game purchases, so you don\'t have to join the experience to see them.',
                ],
                type: 'checkbox',
                default: true,
            },
            QuickOutfitsEnabled: {
                label: 'Switch Outfits from Experience Pages',
                description: [
                    'Lets you quickly change into one of your outfits right from an experience page.',
                ],
                type: 'checkbox',
                default: false,
            },
            privateGameViewerEnabled: {
                label: 'View Private and Moderated Experiences',
                description: [
                    'Rebuilds the page of private or moderated experiences so you can still view them.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    privateGameDetectionFallbackEnabled: {
                        label: 'Use Extra Checks to Detect Private Experiences',
                        description: [
                            'Double-checks whether an experience is private or moderated when you open its link directly.',
                            '**Good to know:** Without this, some links may show Roblox\'s error page instead.',
                        ],
                        type: 'checkbox',
                        default: false,
                        requiredPermissions: ['webRequest'],
                    },
                },
            },
            gamePassViewerEnabled: {
                label: 'View Passes of Private and Moderated Experiences',
                description: [
                    'Rebuilds the pass pages of private or moderated experiences so you can still view them.',
                ],
                type: 'checkbox',
                default: true,
            },
            friendsPlayedEnabled: {
                label: 'Show Friends Who Played',
                description: [
                    'Shows which of your friends have played the experience.',
                ],
                type: 'checkbox',
                default: true,
            },
            underReviewPillEnabled: {
                label: 'Show When an Experience Is Being Reviewed',
                description: [
                    'Shows a small notice on experience pages while Roblox is reviewing whether the experience is suitable for all ages.',
                ],
                type: 'checkbox',
                default: true,
                locked: 'Roblox patched this feature.',
                isPermanent: true,
            },
            botdataEnabled: {
                label: 'Warn About Experiences with Many Bots',
                description: [
                    'Shows a notice in the description when an experience seems to have a lot of bot players.',
                    '**Good to know:** It doesn\'t show a bot count, because the sample is too small to be accurate.',
                ],
                type: 'checkbox',
                default: true,
            },
            subplacesEnabled: {
                label: 'Show an Experience\'s Subplaces',
                description: [
                    'Adds a tab to experience pages listing the other places inside that experience.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    subplacesSortEnabled: {
                        label: 'Sort Subplaces',
                        description: [
                            'Adds sort and order controls to the Subplaces tab.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            hiddenBadgesEnabled: {
                usesRofluxApi: true,
                label: 'Show Hidden Badges',
                description: [
                    'Adds a Hidden Badges tab to experience pages with the badges Roblox normally hides.',
                    'Hidden badges information powered by [Rolimon\'s](https://www.rolimons.com/)',
                ],
                type: 'checkbox',
                default: true,
                indexedDbStore: 'badges',
            },
            badgeLayoutToggleEnabled: {
                label: 'Switch Badges Between List and Grid',
                description: [
                    'Adds a List / Grid toggle to the badges section of experiences.',
                ],
                type: 'checkbox',
                default: true,
            },
            badgeSortEnabled: {
                label: 'Sort Badges',
                description: [
                    'Adds a Sort menu to the badges section of experiences.',
                    'Sort by recently updated, newest, oldest, most or least won, won yesterday, rarity or name.',
                ],
                type: 'checkbox',
                default: true,
            },
            badgeOwnershipEnabled: {
                label: 'Dim Badges You Don\'t Have',
                description: [
                    'Darkens the badges you haven\'t earned yet, so the ones you have stand out.',
                ],
                type: 'checkbox',
                default: true,
            },
            badgeEarnedDateEnabled: {
                label: 'Show When You Earned a Badge',
                description: [
                    'Shows the date you earned a badge on badge and experience pages.',
                ],
                type: 'checkbox',
                default: true,
            },
            freeBadgeQuotaEnabled: {
                label: 'Show Free Badges Left Today',
                description: [
                    'Shows in an experience\'s stats how many more badges it can create for free today.',
                    '**Good to know:** Roblox lets each experience create 5 free badges every 24 hours.',
                ],
                type: 'checkbox',
                default: false,
            },
            gameStatTimestampsEnabled: {
                label: 'Show Exact Created and Updated Dates',
                description: [
                    'Replaces the Created and Updated dates on experience pages with exact times you can click.',
                ],
                type: 'checkbox',
                default: true,
            },
            updateHistoryEnabled: {
                usesRofluxApi: true,
                label: 'Show an Experience\'s Update History',
                description: [
                    'Adds a tab to experience pages with a heatmap of when the experience was updated.',
                    'This feature was heavily inspired by a RoPro v2 feature.',
                ],
                type: 'checkbox',
                default: true,
                beta: 'This feature is lacking update history data. It will slowly get it over time.',
            },
            recentServersEnabled: {
                label: 'Show Servers You Joined Recently',
                description: [
                    'Shows the last 4 servers you joined on an experience\'s page, so you can rejoin them.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_server_history',
            },
            TotalServersEnabled: {
                usesRofluxApi: true,
                label: 'Show How Many Servers RoFlux Tracks',
                description: [
                    'Shows the total number of servers RoFlux is tracking for the experience.',
                ],
                type: 'checkbox',
                default: true,
            },
            GameVersionEnabled: {
                label: 'Show the Current Place Version',
                description: [
                    'Shows which version the experience is currently on.',
                    '**Good to know:** Mostly useful for developers.',
                ],
                type: 'checkbox',
                default: true,
            },
            TotalSpentGamesEnabled: {
                label: 'Show How Much You\'ve Spent on an Experience',
                description: [
                    'Shows the total Robux you\'ve spent on the experience.',
                    '**Good to know:** RoFlux scans your transactions in the background and keeps the total on this device. It can take a few minutes to appear after installing.',
                ],
                type: 'checkbox',
                default: true,
                indexedDbStore: 'transactions',
                dependedBy: ['spendingEnabled'],
            },
            OldestVersionEnabled: {
                usesRofluxApi: true,
                label: 'Show the Oldest Version Still Running',
                description: [
                    'Shows the oldest place version that servers are still running.',
                    '**Good to know:** Mostly useful for developers.',
                ],
                type: 'checkbox',
                default: true,
            },
            ServerFilterEnabled: {
                label: 'Filter the Server List',
                description: [
                    'Adds filters to an experience\'s server list.',
                    '**For this to work properly, keep \'Improve the Server List\' turned on too.**',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    RegionFiltersEnabled: {
                        usesRofluxApi: true,
                        label: 'Filter Servers by Region',
                        description: [
                            'Adds region filters to the server list.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    UptimeFiltersEnabled: {
                        usesRofluxApi: true,
                        label: 'Filter Servers by Uptime',
                        description:
                            [
                            'Adds filters for how long servers have been running.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    VersionFiltersEnabled: {
                        usesRofluxApi: true,
                        label: 'Filter Servers by Place Version',
                        description:
                            [
                            'Adds filters to show only servers running a specific place version.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            ServerlistmodificationsEnabled: {
                label: 'Improve the Server List',
                description: [
                    'Adds extra info and tools to the server list. The options below turn each part on or off.',
                    '**Good to know:** These also apply to the \'Servers My Friends Are In\' section, and add filters to private servers.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    PrivateServerGridEnabled: {
                        label: 'Show Private Servers in a Grid',
                        description: [
                            'Shows private servers in a compact grid. Only the private servers section changes.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    PinPrivateServersEnabled: {
                        label: 'Pin Private Servers',
                        description: [
                            'Lets you pin private servers so they stay at the top of the list.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    enableShareLink: {
                        label: 'Add a Share Link Button',
                        description: [
                            'Adds a button under Join that copies a link other people can use to join that server.',
                            '**Good to know:** The link goes through fishstrap.app.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    EnableServerUptime: {
                        usesRofluxApi: true,
                        label: 'Show Server Uptime',
                        description: [
                            'Shows roughly how long each server has been running.',
                            '**Good to know:** It\'s an estimate, based on RoFlux tracking hundreds of thousands of servers.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    EnableServerRegion: {
                        usesRofluxApi: true,
                        label: 'Show Server Region',
                        description: [
                            'Shows where each server is located.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    EnablePlaceVersion: {
                        usesRofluxApi: true,
                        label: 'Show Server Version',
                        description: [
                            'Shows which version of the experience each server is running.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    EnableFullServerID: {
                        label: 'Show the Full Server ID',
                        description: [
                            'Shows each server\'s whole ID. Roblox normally shows only part of it.',
                            '**Good to know:** IDs of servers you or your friends are in stay hidden until you hover over them.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },

                    EnableFullServerIndicators: {
                        label: 'Mark Full Servers',
                        description: [
                            'Clearly marks servers that are full, even when RoFlux has no region data for them.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    EnableServerPerformance: {
                        label: 'Show Server Performance',
                        description: [
                            'Shows how well each server is running, so you can skip laggy ones.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    EnableMiscIndicators: {
                        label: 'Mark Servers You Can\'t Join',
                        description: [
                            'Marks servers you can\'t join, like a friend\'s private server.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    EnableDatacenterandId: {
                        label: 'Show Datacenter ID and Server IP',
                        description:
                            [
                            'Shows the datacenter ID and IP address of each server.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            HidePrivateServersEnabled: {
                label: 'Option to Hide Private Servers',
                description: [
                    'Adds an option to hide private servers from the server list.',
                ],
                type: 'checkbox',
                default: false,
                storageKey: 'hiddenFriendPrivateServers',
                experimental: 'Has a few quality of life issues.',
            },
            PrivateQuickLinkCopy: {
                label: 'Copy or Make Private Server Links Quickly',
                description: [
                    'Adds buttons to copy a private server\'s link or generate a new one in one click.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    privateServerFriendsToggleEnabled: {
                        label: 'Add a Friends Allowed Switch',
                        description: [
                            'Adds a Friends Allowed switch under Allow Joining, so you can let friends in or keep them out without opening the server settings.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            autoFriendsAllowedEnabled: {
                label: 'Allow Friends on New Private Servers',
                description: [
                    'Turns on Friends Allowed as soon as you create a private server, so friends can join right away.',
                    '**Good to know:** Only new servers change. Your existing servers stay as they are.',
                ],
                type: 'checkbox',
                default: false,
            },
            thumbnailAltTextEnabled: {
                label: 'Show Thumbnail Descriptions (Alt Text)',
                description: [
                    'Adds an ALT button to the corner of experience thumbnails that shows the image\'s description when you hover over it.',
                ],
                type: 'checkbox',
                default: true,
            },
            thumbnailAiDisclosureEnabled: {
                label: 'Mark Experiences Made with Roblox AI Build',
                description: [
                    'Shows a notice under the maturity label when an experience was generated with Roblox\'s AI Build tool.',
                    '**Good to know:** There\'s a very small chance this is wrong.',
                ],
                type: 'checkbox',
                default: true,
            },
        },
    },
    Profile: {
        title: 'Profile',
        settings: {
            profileHistoryEnabled: {
                label: 'Show Account Age and Past Usernames',
                description: [
                    'Adds chips under someone\'s @username showing the date their account was made, how many days ago that was, and any usernames they used before.',
                    '**Good to know:** Click \'Past names\' to see the full list. Roblox only keeps usernames that were changed, not display names.',
                ],
                type: 'checkbox',
                default: true,
            },
            userGamesEnabled: {
                label: 'Show a User\'s Hidden Experiences',
                description: [
                    'Shows the experiences a user has hidden from their profile.',
                ],
                type: 'checkbox',
                default: true,
            },
            avatarDownloadEnabled: {
                label: 'Download Someone\'s Avatar as an Image',
                description: [
                    'Adds a button to profiles that saves the user\'s avatar as a PNG.',
                ],
                type: 'checkbox',
                default: false,
            },
            profilePronouns: {
                usesRofluxApi: true,
                label: 'Your Pronouns',
                description: [
                    'Shows your pronouns next to your username for other RoFlux users.',
                    '**Good to know:** Up to 15 characters. Emojis and spaces are fine; characters like /, commas and ; are turned into |.',
                ],
                type: 'input',
                placeholder: 'Enter Pronouns',
                maxLength: 15,
                showCharacterCount: true,
                useGraphemeLength: true,
                trim: true,
                replaceSpecialCharactersWithPipe: true,
                agreementKey: 'roflux_pronouns_guidelines_agreed',
                default: null,
            },
            profileNotesEnabled: {
                label: 'Private Notes on Profiles',
                description: [
                    'Adds a private note box to profiles, so you can remember who someone is.',
                    '**Good to know:** Notes stay on this device and are never sent to RoFlux or Roblox. Up to 256 characters each.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_profile_notes',
                childSettings: {
                    profileNotesBackup: {
                        label: 'Back Up Your Notes',
                        description: [
                            'Export all your profile notes to a .json file, or import them from one.',
                            '**Good to know:** Imported notes are added to the notes you already have in this browser.',
                        ],
                        type: 'buttonGroup',
                        buttons: [
                            {
                                id: 'export-roflux-profile-notes',
                                text: 'Export Notes',
                            },
                            {
                                id: 'import-roflux-profile-notes',
                                text: 'Import Notes',
                            },
                        ],
                    },
                },
            },
            profileViewsEnabled: {
                label: 'Show Profile View Counts',
                description: [
                    'Shows how many times a profile has been viewed.',
                    '**Good to know:** Turning this off hides view counts for you and hides your own views from other RoFlux users.',
                    'Credit to [syra](https://www.roblox.com/users/170038374/profile) for making a concept which this feature is based on.',
                ],
                type: 'checkbox',
                default: true,
                locked: 'Due to people selling RoFlux profile views as a service.',
                isPermanent: true,
            },
            creatorStatsEnabled: {
                label: 'Show Creator Stats',
                description: [
                    'Shows a user\'s combined players online, total experience visits and community members on their profile.',
                ],
                type: 'checkbox',
                default: false,
            },
            socialLinksEnabled: {
                label: 'Show Social Links',
                description: [
                    'Shows a user\'s social links under their profile description.',
                ],
                type: 'checkbox',
                default: false,
            },
            profileCustomizationEnabled: {
                usesRofluxApi: true,
                label: 'Quick Profile Customization',
                description: [
                    'Adds a Customize button to your own profile for quickly switching your avatar border.',
                ],
                type: 'checkbox',
                default: true,
            },
            profileShowcaseEnabled: {
                usesRofluxApi: true,
                label: 'Profile Showcase Tab',
                description: [
                    'Adds a Showcase tab to profiles where people can feature a favorite experience and community.',
                    'Credit to [syra](https://www.roblox.com/users/170038374/profile) for making a concept which this feature is based on.',
                ],
                type: 'checkbox',
                default: true,
            },
            profilePlaytimeEnabled: {
                usesRofluxApi: true,
                label: 'Show What Someone Plays and When',
                description: [
                    'Adds a Playtime section to the bottom of profiles, with a heatmap and graph of what the user played and when.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    profilePlaytimePublic: {
                        label: 'Let Others See Your Playtime',
                        description: [
                            'Lets anyone with RoFlux see the Playtime section on your profile.',
                            '**Good to know:** When this is off, only you can see your playtime.',
                        ],
                        type: 'checkbox',
                        default: false,
                        donatorTier: 3,
                        donatorReason:
                            'Donator Tier 3 is required to make your playtime public.',
                    },
                },
            },

            userSniperEnabled: {
                label: 'Join Someone the Moment They Start Playing',
                description: [
                    'Waits for a user to join an experience, then joins them right away. Handy for popular players lots of people try to join.',
                    '### Requirements',
                    '- The user has to allow joins from everyone, or be your friend.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    deeplinkEnabled: {
                        label: 'Join Through Deeplinks (Faster)',
                        description: [
                            'Uses Roblox deeplinks to join even faster.',
                            '**Good to know:** This can be less reliable.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },

            profile3DRenderEnabled: {
                label: 'Show Profile Avatars in 3D',
                description: [
                    'Replaces the profile avatar with RoFlux\'s own 3D viewer, with more options.',
                    '**Good to know:** The other 3D avatar settings need this turned on.',
                    'This feature was made possible because of {{[RoAvatar](https://github.com/steinann/RoAvatar) githubLink}} ❤️',
                ],
                type: 'checkbox',
                default: false,

                experimental:
                    'This feature may cause performance issues. And may be buggy',
                childSettings: {
                    profileRenderRotateEnabled: {
                        label: 'Slowly Spin the Avatar',
                        description: [
                            'Slowly rotates the 3D avatar on profile pages.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    profile3DRenderPostProcessing: {
                        label: 'Use High-Quality 3D Effects',
                        description:
                            [
                            'Adds effects like bloom and soft shadows to the 3D avatar.',
                            '**Good to know:** This needs a powerful device. Turn it off if the profile feels slow.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            groupFiltersEnabled: {
                label: 'Sort and Filter Communities on Profiles',
                description: [
                    'Adds sorting (A–Z, Z–A, newest, oldest) and a row or grid view to the Communities section of profiles.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_group_filters_view',
            },
            trustedConnectionsEnabledv3: {
                label: 'Manage Trusted Friends on the Website',
                description: [
                    'Lets you request, accept and remove Trusted Friends from the (...) menu on a friend\'s profile, for friends who are eligible.',
                    '**Good to know:** Trusted Friends may not be available in your region.',
                    '**Note:** Roblox uses an algorithm that may prevent adding someone even if they meet these requirements. [Learn more here.](https://en.help.roblox.com/hc/en-us/articles/46158344285204)',
                ],
                type: 'checkbox',
                default: true,
                isPermanent: true,
                locked: 'Roblox is rolled out their own version of it.',
            },

            lastOnlineEnabled: {
                label: 'Show When a Friend Was Last Online',
                description: [
                    'Shows on a friend\'s profile when they were last online.',
                    '**Good to know:** Only works for people on your friends list.',
                ],
                type: 'checkbox',
                default: true,
            },
            friendsSinceEnabled: {
                label: 'Show How Long You\'ve Been Friends',
                description:
                    [
                    'Shows how long you\'ve been friends with someone, on their profile and in your friends list.',
                ],
                type: 'checkbox',
                default: true,
            },
            mutualFriendsEnabled: {
                label: 'Show Mutual Friends',
                description: [
                    'Shows how many friends you have in common with a user on their profile.',
                    '**Good to know:** Click it to see them in a Mutuals tab on their friends page.',
                ],
                type: 'checkbox',
                default: true,
            },
            followsYouEnabled: {
                label: 'Show Who Follows You',
                description:
                    [
                    'Adds a "Follows you" label next to the username of anyone who follows you.',
                ],
                type: 'checkbox',
                default: true,
            },
            friendRequestFiltersEnabled: {
                label: 'Filter and Sort Friend Requests',
                description: [
                    'Adds a Filters button to your friend requests. Filter by Roblox Plus, verified and admin badges, mutual friends, friend, follower and following counts, and join date.',
                    '**Good to know:** You can also sort requests by date sent, mutual friends, counts or join date, and you\'ll see your real number of requests once filters are open.',
                ],
                type: 'checkbox',
                default: true,
            },
            friendRequestCardsEnabled: {
                label: 'Show Where Friend Requests Came From',
                description: [
                    'Shows on each friend request when it was sent and where it was sent from.',
                ],
                type: 'checkbox',
                default: true,
            },
            hideIgnoreAllRequestsEnabled: {
                label: 'Hide the Ignore All Button',
                description: [
                    'Hides the "Ignore all" button on your friend requests page, so you can\'t press it by accident.',
                ],
                type: 'checkbox',
                default: false,
            },
            groupRoleEnabled: {
                label: 'Show Someone\'s Community Roles',
                description:
                    [
                    'Shows a user\'s role in each community on their profile.',
                ],
                type: 'checkbox',
                default: true,
                locked: 'Roblox released their own version of this.',
                isPermanent: true,
            },

            groupJoinedDateEnabled: {
                label: 'Show When Someone Joined a Community',
                description:
                    [
                    'Shows on profiles when the user joined each community.',
                ],
                type: 'checkbox',
                default: true,
            },
            showFriendedFromEnabled: {
                label: 'Show Where You Became Friends',
                description:
                    [
                    'Shows where you became friends with someone, like in an experience or from their profile.',
                ],
                type: 'checkbox',
                default: true,
            },
            lastPlayedTogetherEnabled: {
                label: 'Show What You Play Together Most',
                description:
                    [
                    'Shows on a friend\'s profile the experience you\'ve played together the most.',
                ],
                type: 'checkbox',
                default: false,
            },
            bulkUnfriendEnabled: {
                label: 'Unfriend Several People at Once',
                description:
                    [
                    'Lets you select and remove multiple friends from your friends list in one go.',
                ],
                type: 'checkbox',
                default: true,
            },
            bulkBadgeRemoverEnabled: {
                label: 'Delete Several Badges at Once',
                description: [
                    'Lets you select and delete many of your badges in one go.',
                ],
                type: 'checkbox',
                default: true,
            },
            unfriendDetectorEnabled: {
                label: 'Tell Me When Someone Unfriends Me',
                experimental: 'May cause issues',
                type: 'checkbox',
                default: false,
                description: [
                    'Keeps track of your friends list and shows a popup with who unfriended you.',
                ],
            },
            PrivateServerBulkEnabled: {
                label: 'Turn Off Several Private Servers at Once',
                description: [
                    'Adds a toggle to the Private Servers tab of your inventory for setting many servers to inactive, or back to active, at once.',
                ],
                type: 'checkbox',
                default: true,
            },
            idVerificationBadgeEnabled: {
                label: 'Show If Someone Verified Their ID',
                description: [
                    'Shows whether a user has verified their ID, in the More tab of their profile.',
                ],
                type: 'checkbox',
                default: true,
            },
            ageVerificationBadgeEnabled: {
                label: 'Show If Someone Completed Age Check',
                description: [
                    'Shows whether a user has completed Roblox\'s age check, in the More tab of their profile.',
                ],
                type: 'checkbox',
                default: true,
            },
            statusBubbleEnabled: {
                usesRofluxApi: true,
                label: 'Status Bubbles',
                description: [
                    'Lets you set a status bubble on your profile, and see the status bubbles of other RoFlux users.',
                    '**Your status is saved on RoFlux\'s servers so anyone with RoFlux can see it.**',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    statusBubbleHomePage: {
                        label: 'Show Friends\' Status Bubbles Around the Site',
                        description: [
                            'Shows your friends\' status bubbles on Home and other places friends appear.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    statusImagesEnabled: {
                        label: 'Add an Image to Your Status',
                        description: [
                            'Lets you add an image to your status bubble using a decal ID.',
                            '**The image is saved on RoFlux\'s servers so anyone with RoFlux can see it.**',
                        ],
                        type: 'checkbox',
                        default: true,
                        donatorTier: 3,
                        donatorReason:
                            'Donator Tier 3 is required to add images to your status.',
                    },
                    hideStatusImages: {
                        label: 'Hide Images in Other People\'s Statuses',
                        description: [
                            'Hides images in other users\' status bubbles. Their text still shows.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            donationbuttonEnable: {
                label: 'Donate to Someone from Their Profile',
                description: [
                    'Adds a Donate button to profiles, so you can send someone Robux without joining an experience.',
                ],
                type: 'checkbox',
                default: false,
                locked: 'Roblox made this impossible.',
                isPermanent: true,
            },

            categorizeWearingEnabled: {
                label: 'Better Currently Wearing Section',
                description: [
                    'Splits \'Currently Wearing\' on profiles into categories like Items, Emotes, Body Parts and Animations, with nicer item cards and the total outfit price.',
                    'This feature was heavily inspired by a [roseal](https://www.roseal.live/) feature.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    CategorizeBodyParts: {
                        label: 'Give Body Parts Their Own Category',
                        description:
                            [
                            'Shows body parts in a separate category.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    CategorizeEmotes: {
                        label: 'Give Emotes Their Own Category',
                        description:
                            [
                            'Shows emotes in a separate category.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    CategorizeAnimations: {
                        label: 'Give Animations Their Own Category',
                        description:
                            [
                            'Shows animations in a separate category.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            userRapEnabled: {
                label: 'Show Someone\'s Total RAP and Value',
                description: [
                    'Shows the total RAP and value of a user\'s limiteds on their profile.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    HideSerial: {
                        label: 'Hide Serial Numbers Until Hovered',
                        description: [
                            'Hides the serial numbers on limiteds until you hover over them.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            useroutfitsEnabled: {
                label: 'Show Someone\'s Saved Outfits',
                description: [
                    'Lets you browse a user\'s saved outfits on their profile.',
                ],
                type: 'checkbox',
                default: true,
            },
            RoFluxBadgesEnable: {
                usesRofluxApi: true,
                label: 'Show RoFlux Badges on Profiles',
                description: [
                    'Shows RoFlux\'s own badges on profiles. Turn this off to hide all of them.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    robloxGroupFeaturesEnabled: {
                        label: 'Show Roblox Program Badges',
                        description: [
                            'Shows badges for Roblox programs, like the Star Creator Program and the Roblox Community Feedback Program.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    rofluxTeamBadgesEnabled: {
                        label: 'Show RoFlux Team Badges',
                        description: [
                            'Shows badges for the RoFlux team, like creator, contributor, translator, tester and artist.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    donatorBadgesEnabled: {
                        label: 'Show Donator Badges',
                        description: [
                            'Shows donator tier badges for people who supported RoFlux.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    customProfileBadgesEnabled: {
                        label: 'Show Custom Badges',
                        description: [
                            'Shows the custom profile badges donators got from RoFlux.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            profileBackgroundGradientEnabled: {
                usesRofluxApi: true,
                label: 'Show Profile Background Gradients',
                description: [
                    'Shows the background gradient each user picked on their profile.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    profileGradient: {
                        label: 'Your Profile Gradient',
                        description:
                            [
                            'Pick the gradient shown behind your own profile.',
                        ],
                        type: 'gradient',
                        avatarPreview: true,
                        donatorTier: 2,
                        donatorReason:
                            'Donator Tier 2 is required to set a custom profile gradient. This feature is purely cosmetic and rewards donors.',
                        default: {
                            enabled: false,
                            color1: '#667eea',
                            color2: '#764ba2',
                            angle: 135,
                            fade: 100,
                        },
                    },
                    applyGradientToAvatarTile: {
                        label: 'Use Gradients on Avatar Thumbnails Too',
                        description: [
                            'Also shows the gradient behind profile thumbnails around the site, like on Home.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            bannedUserViewerEnabled: {
                label: 'View Banned Users\' Profiles',
                description: [
                    'Lets you view the profiles of banned users.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    bannedUserDetectionFallbackEnabled: {
                        label: 'Use Extra Checks to Detect Banned Users',
                        description: [
                            'Double-checks whether a user is banned when you open their profile link directly.',
                            '**Good to know:** Without this, some banned profiles may show Roblox\'s error page instead.',
                        ],
                        type: 'checkbox',
                        default: false,
                        requiredPermissions: ['webRequest'],
                    },
                },
            },
            avatarBorderEnabled: {
                usesRofluxApi: true,
                label: 'Show Avatar Borders',
                description: [
                    'Shows decorative borders around avatars on friend tiles and profiles.',
                    '**Your selected border is saved to RoFlux\'s servers so other RoFlux users can see it.**',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    avatarBorderChoice: {
                        label: 'Choose Your Avatar Border (Free)',
                        description: [
                            'Pick any avatar border, completely free.',
                        ],
                        type: 'button',
                        buttonText: 'Open Border Store',
                        event: 'roflux:openBorderStore',
                        avatarPreview: true,
                        donatorTier: 3,
                        donatorReason:
                            'Donator Tier 3 gets all avatar borders for free.',
                        default: 'none',
                    },
                },
            },
            profileFrameEnabled: {
                usesRofluxApi: true,
                label: 'Show Profile Frames',
                description: [
                    'Draws a frame around the avatar on profile pages. Unlike borders, frames wrap the whole avatar area, not just the tile.',
                    '**Your selected frame is saved to RoFlux\'s servers so other RoFlux users can see it.**',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    profileFrameChoice: {
                        label: 'Choose Your Profile Frame',
                        description: [
                            'Pick a frame from the Frames tab of the RoFlux store.',
                        ],
                        type: 'button',
                        buttonText: 'Open Frame Store',
                        event: 'roflux:openFrameStore',
                        default: 'none',
                    },
                },
            },
            improvedAvatarCard: {
                label: 'Cleaner Avatar Card',
                description: [
                    'Adds some space around the profile avatar for a cleaner, more modern look.',
                ],
                type: 'checkbox',
                default: true,
            },
            usernameColor: {
                label: 'Show Someone\'s In-Game Chat Color',
                description: [
                    'Colors a user\'s name on their profile with the color Roblox gives them in in-game chat.',
                    'Inspired by https://github.com/RyloRiz/rblx-name-color.',
                ],
                type: 'checkbox',
                default: false,
            },
            displayNameGradientEnabled: {
                usesRofluxApi: true,
                label: 'Show Gradient Display Names',
                description: [
                    'Shows three-color gradient display names on profiles.',
                    '**Good to know:** Setting your own gradient name needs Donator Tier 3.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    displayNameGradient: {
                        label: 'Your Display Name Gradient',
                        description:
                            [
                            'Pick the three colors for your display name gradient.',
                        ],
                        type: 'gradient',
                        colorCount: 3,
                        previewText: 'Display Name',
                        donatorTier: 3,
                        donatorReason:
                            'Donator Tier 3 is required to customize your display name gradient.',
                        default: {
                            enabled: false,
                            color1: '#ff4ecd',
                            color2: '#ffe66d',
                            color3: '#4dd4ff',
                            angle: 90,
                            fade: 100,
                        },
                    },
                    displayNameGradientEffect: {
                        label: 'Your Display Name Effect',
                        description:
                            [
                            'Add an optional shine, roll or bloom effect to your gradient display name.',
                        ],
                        type: 'select',
                        options: [
                            { value: 'none', label: 'None' },
                            { value: 'shine', label: 'Shine' },
                            {
                                value: 'shine-bloom',
                                label: 'Shine + Bloom',
                            },
                            {
                                value: 'roll',
                                label: 'Gradient Roll',
                            },
                            {
                                value: 'roll-bloom',
                                label: 'Gradient Roll + Bloom',
                            },
                            { value: 'sparkles', label: 'Bloom' },
                            {
                                value: 'blooming-bloom',
                                label: 'Blooming Bloom',
                            },
                        ],
                        default: 'none',
                        donatorTier: 3,
                        donatorReason:
                            'Donator Tier 3 is required to use display name effects.',
                    },
                },
            },
        },
    },
    Home: {
        title: 'Home',
        settings: {
            homePlaytimeEnabled: {
                usesRofluxApi: true,
                label: 'Show Your Playtime on Home',
                description: [
                    'Adds a Playtime row to Home with your most-played experiences, and shows how long you\'ve played on each experience card.',
                    '**Good to know:** Switch between this week, this month and all time. It needs \'Track How Long You Play\' (in Miscellaneous) turned on, and only counts time from when you installed RoFlux.',
                ],
                type: 'checkbox',
                default: true,
            },
            homeGreetingEnabled: {
                label: 'Greet Me on the Home Page',
                description: [
                    'Replaces the Home page header with a greeting, your avatar and your username.',
                    '**Good to know:** It says good morning, afternoon, evening or night based on your local time.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    homeGreetingCustomEnabled: {
                        label: 'Use My Own Greeting',
                        description: [
                            'Shows your own message instead of the time-based greeting.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    homeGreetingCustomMessage: {
                        label: 'Your Greeting Message',
                        description: [
                            'The message shown when Use My Own Greeting is on.',
                            'Put **{displayname}** where you want your display name to appear.',
                        ],
                        type: 'input',
                        placeholder: 'Hello, {displayname}',
                        default: 'Hello, {displayname}',
                        maxLength: 100,
                        showCharacterCount: true,
                        inputWidth: '320px',
                    },
                },
            },
            AccurateContinueEnabled: {
                label: 'Sort Continue by When You Last Played',
                description: [
                    'Orders the Continue row on Home by when you actually last played each experience.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    accurateContinueAutoRefreshEnabled: {
                        label: 'Refresh Continue Automatically',
                        description: [
                            'Updates the Continue row after you launch an experience, without reloading the page.',
                        ],
                        type: 'checkbox',
                        default: false, // Not on by default cuz people are used to it not updating, so it randomly uipdating will get annoying.
                    },
                },
            },
            pinnedFriendsEnabled: {
                label: 'Pin Friends to the Front',
                description: [
                    'Adds a Pin option to the friend menu on Home that keeps someone at the front of your friends row.',
                    '**Good to know:** Pinned friends stay first whatever their status, so the people you actually play with aren\'t buried behind everyone who happens to be online.',
                ],
                type: 'checkbox',
                default: false,
                storageKey: ['roflux_pinned_friends'],
            },
            underratedGamesEnabled: {
                usesRofluxApi: true,
                label: 'Show Underrated Experiences on Home',
                description: [
                    'Adds a row of underrated experiences picked by the RoFlux community to Home.',
                ],
                type: 'checkbox',
                default: true,
            },
            friendsSecondRowEnabled: {
                label: 'Show Two Rows of Friends on Home',
                description: [
                    'Shows a second row in the friends carousel on Home instead of just one.',
                    '**Good to know:** Other extensions may override this.',
                ],
                type: 'checkbox',
                default: false,
                locked: 'Caused issues with other extensions.',
                isPermanent: false,
            },
            HideAddFriendsButton: {
                label: 'Hide the Add Friends Button on Home',
                description: [
                    'Removes the Add Friends button from Home and gives the space to your friend cards.',
                ],
                type: 'checkbox',
                default: false,
            },
            friendsCarouselRedesignEnabled: {
                label: 'Use the Roblox App\'s Friends Carousel',
                description: [
                    'Replaces the friends row on Home with the carousel from the Roblox app, with arrows to scroll through friends.',
                ],
                type: 'checkbox',
                default: false,
            },

            friendLabelsEnabled: {
                label: 'Label Your Friends',
                description: [
                    'Create colored labels with icons and put them on friends, shown on Home and the Friends page.',
                ],
                type: 'checkbox',
                default: false,
                storageKey: [
                    'roflux_friend_labels',
                    'roflux_friend_labels_v2',
                ],
            },

            friendUsernamesEnabled: {
                label: 'Show Usernames on Friend Cards',
                description: [
                    'Shows each friend\'s @username under their display name on Home.',
                    'In \'Servers My Friends Are In\', friends show as \'DisplayName (@Username)\', and hovering their avatar shows the username too.',
                    '**Good to know:** Other extensions may override this.',
                ],
                type: 'checkbox',
                default: false,
            },
            robloxAdminBadgesEnabled: {
                label: 'Show Roblox Admin Badges',
                description: [
                    'Shows the official Roblox Administrator badge next to names on user cards, like on Home and in your friends list.',
                ],
                type: 'checkbox',
                default: true,
            },
            homeLayoutEnabled: {
                label: 'Rearrange the Home Page',
                description: [
                    'Lets you save your own order for the rows on Home.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    homeLayoutButtonEnabled: {
                        label: 'Show the Layout Button on Home',
                        description: [
                            'Adds the RoFlux Layout button to Home for changing the row order.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            currentlyPlayingSubplaceEnabled: {
                label: 'Show Exactly Which Place Someone Is In',
                description: [
                    'Shows the exact place (subplace) and main experience a user is playing.',
                    '**Good to know:** Turning this off turns off both options below.',
                ],
                type: 'checkbox',
                default: false,
                experimental: 'May cause issues',
                locked: 'Disabled due to it not fitting the vision of the extension and it being extremely broken.',
                isPermanent: true,
                childSettings: {
                    currentlyPlayingSubplaceHomeEnabled: {
                        label: 'On Home Friend Cards',
                        description: [
                            'Shows the place on friend cards on Home.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    currentlyPlayingSubplaceProfileEnabled: {
                        label: 'On Profile Pages',
                        description: [
                            'Shows the place and its details on profile pages.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
        },
    },
    Communities: {
        title: 'Communities',
        settings: {
            groupGamesEnabled: {
                label: 'Show a Community\'s Hidden Experiences',
                description: [
                    'Shows the experiences a community has hidden.',
                ],
                type: 'checkbox',
                default: true,
            },
            pendingRobuxEnabled: {
                label: 'Show Pending Robux Arriving Soon',
                description: [
                    'Estimates how many of a community\'s pending Robux will become available in the next 24 hours.',
                ],
                experimental:
                    'May be inaccurate. And will take ages depending on the amount of sales',
                type: 'checkbox',
                default: false,
            },
            antibotsEnabled: {
                label: 'Scan a Community for Bots',
                description: [
                    'Adds a button that scans all members of a community for bots, then lets you quickly ban or kick them.',
                    '**Good to know:** Bots are detected by similar avatars and display names, so it isn\'t 100% accurate.',
                ],
                experimental: 'Takes ages since Roblox has heavy rate limits.',
                type: 'checkbox',
                default: true,
                locked: "This broke in a UI update and wasn't very effective because of rate limits.",
                isPermanent: false,
            },
            QuickActionsEnabled: {
                label: 'Ban or Kick Many Members at Once',
                description: [
                    'Adds a Quick Actions button for banning or kicking several members of a community in one go.',
                ],
                type: 'checkbox',
                default: true,
                locked: "This broke in a UI update and wasn't very effective because of rate limits.",
                isPermanent: false,
            },
            draggableGroupsEnabled: {
                label: 'Reorder Your Communities by Dragging',
                description: [
                    'Hold a community for a moment, then drag it up or down to reorder your list.',
                    '**Good to know:** Your order is saved and stays after you refresh.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_groups_order',
            },
            bulkLeaveGroupsEnabled: {
                label: 'Leave Several Communities at Once',
                description: [
                    'Lets you select and leave many communities in one go.',
                ],
                type: 'checkbox',
                default: true,
            },
            pendingGroupsTabEnabled: {
                label: 'Show Communities You\'ve Requested to Join',
                description: [
                    'Adds a Joined / Pending switch to your communities list, so you can see your pending join requests.',
                ],
                type: 'checkbox',
                default: true,
            },
            groupPlaceVisitsEnabled: {
                label: 'Show a Community\'s Total Visits',
                description: [
                    'Shows the combined visits of all of a community\'s experiences in its insights section.',
                ],
                type: 'checkbox',
                default: true,
            },
            groupCreateDateEnabled: {
                label: 'Show When a Community Was Created',
                description: [
                    'Shows a community\'s creation date in its header.',
                ],
                type: 'checkbox',
                default: true,
            },
            groupPendingFundsEnabled: {
                label: 'Show a Community\'s Pending Funds',
                description: [
                    'Shows a community\'s pending Robux in the funds section of its info window.',
                    '**Good to know:** Only works when the community\'s funds are public.',
                ],
                type: 'checkbox',
                default: true,
            },
            groupFundsPillEnabled: {
                label: 'Show Community Funds at the Top',
                description: [
                    'Shows a community\'s funds as a small pill on its page whenever your role can see them, even if they aren\'t public.',
                    '**Good to know:** Click it to open the revenue summary.',
                ],
                type: 'checkbox',
                default: false,
            },
        },
    },
    Avatar: {
        title: 'Avatar',
        settings: {
            forceR6Enabled: {
                label: 'Remove the R6 Warning',
                description: [
                    'Stops the warning that pops up when you switch your avatar to R6.',
                ],
                type: 'checkbox',
                default: true,
            },
            multiEquipEnabled: {
                label: 'Wear More Items at Once',
                description: [
                    'Lets you equip several items of the same type, like accessories, without using the Advanced tab.',
                ],
                type: 'checkbox',
                default: true,
            },
            stickyAvatarEnabled: {
                label: 'Keep the Avatar Preview in View',
                description:
                    [
                    'Keeps your avatar preview on screen while you scroll the avatar editor.',
                ],
                type: 'checkbox',
                default: true,
            },
            avatarFiltersEnabled: {
                label: 'Filter Items in the Avatar Editor',
                description: [
                    'Adds filters to the avatar editor, like items with effects, limiteds, and on sale or off sale.',
                ],
                type: 'checkbox',
                default: true,
            },
            searchbarEnabled: {
                label: 'Search Items in the Avatar Editor',
                description: [
                    'Adds a search bar to the avatar editor for finding your items quickly.',
                ],
                type: 'checkbox',
                default: true,
            },
            advancedAvatarTabEnabled: {
                label: 'Advanced Avatar Editing',
                description: [
                    'Adds an Advanced button under your avatar in the avatar editor.',
                    'Add items by name or ID, change the order of layered clothing, and move, rotate and resize accessories. You can also set up your full-body and headshot thumbnails, with every change previewed instantly using RoAvatar.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: ['roflux_advanced_avatar_prefs'],
            },
            bodyColorsEnabled: {
                label: 'Pick Any Body Color',
                description: [
                    'Adds a custom color picker to body colors in the avatar editor, so you\'re not limited to Roblox\'s presets.',
                    '**Good to know:** Colors you pick are saved next to the presets. Right-click a saved color to remove it.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: ['roflux_body_color_presets'],
            },
            bodyCategoriesEnabled: {
                label: 'Show Extra Avatar Categories',
                description: [
                    'Adds Mood Animations and Dynamic Heads (Asset) to the Body tab, and Eyebrows (Asset) and Eyelashes (Asset) to the Makeup tab.',
                ],
                type: 'checkbox',
                default: true,
            },
            gameOutfitsEnabled: {
                label: 'Wear a Different Outfit per Experience',
                description: [
                    'Set an outfit that\'s put on automatically when you play: one for R6 experiences and one for R15.',
                    '**Good to know:** Experiences that let you pick your avatar type use the one matching your current type. You can also give a single experience its own outfit from its page, which overrides both.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: ['roflux_game_outfits'],
            },
            avatarRotatorEnabled: {
                label: 'Switch Avatars Automatically',
                description: [
                    'Rotates between avatars you pick on a set interval, so you can have a different avatar each time you join or respawn.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: [
                    'roflux_avatar_rotator_enabled',
                    'roflux_avatar_rotator_ids',
                    'roflux_avatar_rotator_interval',
                ],
            },
        },
    },
    transactions: {
        title: 'Transactions',
        settings: {
            robuxFiatEstimatesEnabled: {
                usesRofluxApi: true,
                label: 'Show Robux in Real Money',
                description: [
                    'Shows an estimated money value next to Robux amounts on the transactions page, community revenue pages and other Robux screens.',
                    '**Good to know:** You can pick the currency, and whether the estimate uses Roblox\'s purchase price or the DevEx cash-out rate.',
                ],
                type: 'checkbox',
                default: false,
                experimental:
                    'Sometimes shows the wrong amount. And it might causes some issues on the site.',
                childSettings: {
                    robuxFiatDisplayCurrency: {
                        label: 'Currency to Show',
                        description: [
                            'The currency RoFlux converts Robux into.',
                        ],
                        type: 'select',
                        options: TRANSACTION_FIAT_CURRENCY_OPTIONS,
                        default: 'USD',
                    },
                    robuxFiatRateMode: {
                        label: 'How to Value Robux',
                        description: [
                            '**Normal Purchase Rate** uses what Roblox charges to buy Robux.',
                            '**DevEx Cash-Out Rate** uses Roblox\'s current DevEx rate of $0.0038 per earned Robux, then converts it to your currency.',
                        ],
                        type: 'select',
                        options: TRANSACTION_FIAT_RATE_OPTIONS,
                        default: 'normal',
                    },
                    robuxFiatEstimateGradient: {
                        label: 'Money Estimate Color',
                        description: [
                            'Pick the gradient used for the money estimate text.',
                        ],
                        type: 'gradient',
                        previewText: '≈ $4.99 USD',
                        default: ROBUX_FIAT_ESTIMATE_DEFAULT_GRADIENT,
                    },
                    robuxFiatEstimateBold: {
                        label: 'Make Money Estimates Bold',
                        description: [
                            'Shows the money estimate text in bold.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    robuxFiatEstimateItalic: {
                        label: 'Make Money Estimates Italic',
                        description: [
                            'Shows the money estimate text in italics.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    devexEstimateEnabled: {
                        label: 'Estimate Your DevEx Earnings',
                        description:
                            [
                            'Shows how much you\'d get from DevEx on the Monetization overview and next to Robux in its charts.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    devexPayoutMethod: {
                        label: 'Your DevEx Payment Method',
                        description:
                            [
                            'The payment method you use in the DevEx portal. RoFlux subtracts its fee, US tax withholding and exchange fees from your DevEx estimates.',
                        ],
                        type: 'select',
                        options: DEVEX_PAYOUT_METHOD_OPTIONS,
                        default: 'paypal',
                    },
                },
            },
            totalspentEnabled: {
                label: 'Show How Much You\'ve Spent in Total',
                description: [
                    'Adds up all the Robux and money you\'ve spent on your account from your transaction history.',
                ],
                type: 'checkbox',
                default: true,
            },
            spendingEnabled: {
                label: 'Break Down Your Spending',
                description: [
                    'Shows a timeline of the Robux you\'ve spent on the transactions page, and how much went to each creator and experience.',
                    '**Good to know:** Click a month or year to filter, or use **View purchases** to see everything you bought from a creator or experience. Uses the same transaction scan as **Show How Much You\'ve Spent on an Experience**.',
                ],
                type: 'checkbox',
                default: true,
                indexedDbStore: 'transactions',
                dependsOn: ['TotalSpentGamesEnabled'],
            },
            revenueEnabled: {
                label: 'Break Down Your Earnings',
                description: [
                    'Shows a timeline of the Robux you\'ve earned from sales on the transactions page, with who bought from you and which experiences sold the most. Also works on the revenue page of communities you manage.',
                    '**Good to know:** Sales are scanned in the background while the page is open, so the first scan can take a while.',
                ],
                type: 'checkbox',
                default: true,
                indexedDbStore: 'transactions',
            },
            totalearnedEnabled: {
                label: 'Show How Much You\'ve Earned in Total',
                description: [
                    'Adds up all the Robux you\'ve earned over the years from passes, item sales and more.',
                ],
                type: 'checkbox',
                default: true,
            },
            pendingrobuxtrans: {
                label: 'Show Your Pending Robux Arriving Soon',
                description: [
                    'Estimates how many of your pending Robux will become available in the next 24 hours.',
                ],
                experimental:
                    'May be inaccurate. And will take ages depending on the amount of sales',
                type: 'checkbox',
                default: false,
            },
        },
    },
    Trading: {
        title: 'Trading',
        settings: {
            tradeValuesEnabled: {
                usesRofluxApi: true,
                label: 'Show Item Values While Trading',
                description: [
                    'Adds useful info to trades, like Rolimons values, value and RAP differences, item demand and trend. Use the options below to pick what shows.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    tradeShowItemValues: {
                        label: 'Value on Each Item',
                        description:
                            [
                            'Shows the Rolimons value on each item card in a trade.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    tradeShowProjectedIndicator: {
                        label: 'Warn About Projected Items',
                        description: [
                            'Shows a warning icon on items whose RAP is likely inflated (projected).',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    tradeShowRareIndicator: {
                        label: 'Mark Rare Items',
                        description: [
                            'Shows an icon on items that are rare.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    tradeShowItemInfo: {
                        label: 'Item Trend, Demand and Risk Tooltip',
                        description:
                            [
                            'Shows a tooltip with each item\'s trend, demand and risk.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    tradeShowTotalValue: {
                        label: 'Total Trade Value',
                        description:
                            [
                            'Shows the total value of each side of the trade.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    tradeShowTotalDemand: {
                        label: 'Average Demand',
                        description:
                            [
                            'Shows the average demand of each side of the trade.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    tradeShowDiffPills: {
                        label: 'Value and RAP Difference',
                        description:
                            [
                            'Shows how much you gain or lose in value and RAP at the bottom of the trade window.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            tradePreviewEnabled: {
                label: 'Preview Trades Before Opening Them',
                description: [
                    'Shows the value difference of a trade in your trade list, before you open it.',
                    'It also shows trade times in an easier-to-read format and adds an "Open in Rolimons" link next to usernames.',
                ],
                type: 'checkbox',
                default: true,
            },
            tradeFilterEnabled: {
                label: 'Search Your Trades by Item',
                description:
                    [
                    'Adds a search bar to the trades page for finding trades that include a specific item.',
                ],
                type: 'checkbox',
                default: true,
            },
            tradeSearchEnabled: {
                label: 'Search Items When Making a Trade',
                description:
                    [
                    'Lets you search both inventories when creating a trade, so you can find items quickly.',
                ],
                type: 'checkbox',
                default: true,
            },
            tradeCompletedDateEnabled: {
                label: 'Show When a Trade Was Completed',
                description:
                    [
                    'Shows the date a completed trade went through, next to when it was sent.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: ['roflux_trade_completed_dates'],
            },
            confirmTradeEnabled: {
                label: 'Show the Trade in the Confirm Popup',
                description:
                    [
                    'Adds a small preview of the trade to the accept / decline confirmation popup, so you know exactly what you\'re agreeing to.',
                ],
                type: 'checkbox',
                default: true,
            },
            tradeProofEnabled: {
                label: 'Copy Trade Proof for Rolimons',
                description:
                    [
                    'Adds a button to copy any trade in Rolimons\' proof format.',
                ],
                type: 'checkbox',
                default: false,
                experimental:
                    "This may be inaccurate and may in some cases cause issues resulting in an inaccurate proof. Please verify it's correct before using it.",
            },
            tradeRiskEnabled: {
                label: 'Show How Risky an Item Is',
                description:
                    [
                    'Shows a risk rating for items, based on their trading history, on item pages and trade pages.',
                ],
                type: 'checkbox',
                default: false,
                experimental:
                    "May be inaccurate. It isn't recommended to rely on this completely.",
            },
            blockUserEnabled: {
                label: 'Block Traders from the Trades Page',
                description:
                    [
                    'Lets you block users from the trades page so they can\'t send you trade offers.',
                ],
                type: 'checkbox',
                default: false,
            },
            sendTradeEnabled: {
                label: 'Send Trades from the Trades Page',
                description:
                    [
                    'Lets you start a new trade offer with someone right from the trades page.',
                ],
                type: 'checkbox',
                default: false,
            },
            tradeRecentItemsEnabled: {
                label: 'Remember Items You Trade Often',
                description: [
                    'Shows items you recently offered and asked for above each inventory when making a trade. Click one to find and select it.',
                    '**Good to know:** Your history is only stored on this device.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_trade_recent_items',
            },
            tradeQuickActionsEnabled: {
                label: 'Quick Trade Filters and Bulk Decline',
                description: [
                    'Adds quick filters to the trades page, like only showing trades above a certain value or hiding trades that lose you value.',
                    '**Good to know:** It also adds a button to decline every received trade that loses you value. You\'ll be asked to confirm first.',
                ],
                type: 'checkbox',
                default: false,
            },
        },
    },
    Plus: {
        title: 'Roblox Plus',
        settings: {
            reducePlusAds: {
                label: 'Tone Down Roblox Plus Ads',
                description: [
                    'Makes Roblox Plus advertising around the site less in your face.',
                    '**Good to know:** Not recommended if you\'re subscribed to Roblox Plus.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    removeAllPlusAdds: {
                        label: 'Remove All Roblox Plus Ads',
                        description: [
                            'Hides Roblox Plus advertising completely instead of just toning it down.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            PlusPrivateServerTooltipEnabled: {
                label: 'Show What Free Private Servers Would Cost',
                description: [
                    'When a private server is free thanks to Roblox Plus, shows its normal price in a tooltip.',
                ],
                type: 'checkbox',
                default: false,
                locked: 'Roblox made their own version of this.',
                isPermanent: true,
            },

            currencyTransferEnabled: {
                label: 'Send Robux from Profiles (App)',
                description: [
                    'Lets Roblox Plus subscribers start sending Robux from the (...) menu on anyone\'s profile.',
                ],
                type: 'checkbox',
                default: true,
                locked: 'Roblox released their own version of this feature',
                isPermanent: true,
                hidden: true,
            },
            sendRobuxEnabled: {
                label: 'Send Robux on the Website',
                description: [
                    'Lets Roblox Plus subscribers send Robux from the (...) menu on anyone\'s profile, right on the website.',
                    'You can also use the "Send" button on the [Buy Robux](https://www.roblox.com/upgrades/robux) page.',
                    '**Good to know:** On accounts under 18, you may need to accept Robux transfers in your notifications.',
                ],
                childSettings: {
                    keepRobuxAppButtonEnabled: {
                        label: 'Keep the Open in App Option',
                        description: [
                            'Keeps Roblox\'s own profile menu option that opens the app to send Robux.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
                type: 'checkbox',
                default: true,
            },
            plusStatsEnabled: {
                label: 'Show Roblox Plus Stats',
                description:
                    [
                    'Shows Roblox Plus stats on the [Plus](https://www.roblox.com/plus) page, even if you aren\'t subscribed.',
                ],
                type: 'checkbox',
                default: true,
            },
            plusTransferLimitsEnabled: {
                label: 'Show Robux Transfer Limits Left',
                description:
                    [
                    'Shows how much more Robux you can send before hitting the daily and monthly Roblox Plus transfer limits, on the [Plus](https://www.roblox.com/plus) page.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_robux_transfer_limits_v1',
            },
            plusReferralEnabled: {
                label: 'Show RoFlux\'s Roblox Plus Referral',
                description:
                    [
                    'Shows RoFlux\'s referral offer on the [Plus](https://www.roblox.com/plus) page.',
                    '**Good to know:** Only people new to Roblox Plus qualify for the reward.',
                ],
                type: 'checkbox',
                default: false,
                hidden: true,
            },
        },
    },
    Navigation: {
        title: 'Navigation',
        settings: {
            commandPaletteEnabled: {
                label: 'Quick Actions (Ctrl+K)',
                description: [
                    'Press Ctrl+K on any Roblox page to open a search box that goes anywhere: jump to a page, open a player\'s profile by username, search experiences or the Marketplace, or find a RoFlux setting.',
                    'On/off settings can be switched right from the box, so you don\'t have to open the settings page.',
                    '**Good to know:** On Mac it\'s Cmd+K. Hold Ctrl (or Cmd) when you press Enter to open the result in a new tab.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    commandPaletteShortcut: {
                        label: 'Shortcut',
                        description: [
                            'The keys that open Quick Actions.',
                        ],
                        type: 'select',
                        options: [
                            { label: 'Ctrl+K', value: 'ctrlK' },
                            { label: 'Ctrl+Shift+K', value: 'ctrlShiftK' },
                            { label: '/ (when not typing)', value: 'slash' },
                        ],
                        default: 'ctrlK',
                    },
                },
            },
            privacyTogglesEnabled: {
                label: 'Privacy Shortcuts in the Top Bar',
                description: [
                    'Adds a <icon filled>lock-closed</icon> button to the top bar for changing your privacy settings in a couple of clicks.',
                    'Pick which shortcuts show in it below.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    // Toggles to be in the menu
                    privacyTogglesDropdownOnlineStatusEnabled: {
                        label: 'Who Can See You\'re Online',
                        description: [
                            'Adds a shortcut for who can see your online status.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    privacyTogglesDropdownJoinStatusEnabled: {
                        label: 'Who Can Join You',
                        description: [
                            'Adds a shortcut for who can join you in experiences.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    privacyTogglesDropdownPrivateServerPrivacyEnabled: {
                        label: 'Who Can Invite You to Private Servers',
                        description: [
                            'Adds a shortcut for who can invite you to private servers.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    privacyTogglesDropdownInventoryPrivacyEnabled: {
                        label: 'Who Can See Your Inventory',
                        description: [
                            'Adds a shortcut for who can view your inventory.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    // Keep this one last please
                    privacyTogglesOldIconEnabled: {
                        label: 'Use the Old Menu Icon',
                        description: [
                            'Shows the old <icon>three-bars-horizontal</icon> icon instead of the lock.',
                            '**Good to know:** Refresh the page after changing this.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            qolTogglesEnabled: {
                label: 'Quick Toggles in the Top Bar',
                description:
                    [
                    'Lets you change your online status, who can join you, private server privacy and inventory visibility from the top bar, without going into settings.',
                ],
                type: 'checkbox',
                default: false,
                exclusiveWith: ['privacyTogglesEnabled'],
                isPermanent: true,
                locked: 'Replaced by Privacy Toggles in Navigation',
                deprecated: 'Replaced by Privacy Toggles in Navigation.',
                hidden: true,
            },
            accountSwitcherEnabled: {
                label: 'Switch Between Accounts',
                description: [
                    'Adds a <icon>person-with-smaller-person</icon> button to the top bar (next to settings, or next to Sign Up when logged out) for saving several Roblox accounts and switching between them.',
                    '**Good to know:** Saved accounts stay in this browser and never leave your device.',
                    '**Anyone who can use this browser can use your saved accounts. Only use this on a device you trust, never on a shared or school computer.**',
                ],
                type: 'checkbox',
                default: false,
                requiredPermissions: ['cookies'],
                storageKey: 'roflux_account_switcher_accounts',
            },
            rofluxStoreSidebarLinkEnabled: {
                label: 'Add RoFlux Store to the Sidebar',
                description:
                    [
                    'Adds a RoFlux Store link under Communities in the Roblox sidebar.',
                ],
                type: 'checkbox',
                default: true,
            },
            sidebarCollapseEnabled: {
                label: 'Collapsible Sidebar',
                description: [
                    'Adds a button to collapse the Roblox sidebar and give pages more room.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'rofluxSidebarCollapsed',
                childSettings: {
                    sidebarExpandOnHover: {
                        label: 'Expand When Hovered',
                        description: [
                            'Opens the collapsed sidebar while your mouse is over it.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            friendsNavbarButtonEnabled: {
                label: 'Friend Requests Button in the Top Bar',
                description: [
                    'Adds a <icon>two-people</icon> button to the top bar that opens your friend requests.',
                ],
                type: 'checkbox',
                default: false,
            },
            messagesNavbarButtonEnabled: {
                label: 'Messages Button in the Top Bar',
                description: [
                    'Adds a <icon>speech-bubble-align-center</icon> button to the top bar that opens your messages.',
                ],
                type: 'checkbox',
                default: false,
            },
            hideFriendRequestCountEnabled: {
                label: 'Hide the Friend Request Count',
                description: [
                    'Hides the number next to Friends in the sidebar.',
                ],
                type: 'checkbox',
                default: false,
            },
            hideMessageCountEnabled: {
                label: 'Hide the Message Count',
                description: [
                    'Hides the number next to Messages in the sidebar.',
                ],
                type: 'checkbox',
                default: false,
            },
            sidebarLayoutEnabled: {
                label: 'Rearrange the Sidebar',
                description: [
                    'Lets you reorder and hide the buttons in the Roblox sidebar.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: [
                    'roflux_sidebar_layout_order',
                    'roflux_sidebar_layout_hidden',
                ],
            },
            voiceBanIndicatorEnabled: {
                label: 'Show When Your Voice Chat Is Suspended',
                description: [
                    'Shows an icon in the top bar while your Roblox voice chat is suspended.',
                ],
                type: 'checkbox',
                default: true,
            },
            topbarLayoutEnabled: {
                label: 'Rearrange the Top Bar',
                description: [
                    'Lets you reorder and hide the buttons in the Roblox top bar.',
                ],
                type: 'checkbox',
                default: false,
                storageKey: [
                    'roflux_topbar_layout_order',
                    'roflux_topbar_layout_hidden',
                ],
                locked: 'Too much work to up keep. Sorry :C',
                isPermanent: true,
            },
            moreRobuxDigitsEnabled: {
                label: 'Show More of Your Robux Balance',
                description: [
                    'Shows extra digits when your balance is shortened, like 1.25M instead of 1M+.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    moreRobuxDigits: {
                        label: 'Decimal Places',
                        description: [
                            'How many digits to show after the decimal point.',
                        ],
                        type: 'select',
                        options: [
                            { label: '1 digit', value: '1' },
                            { label: '2 digits', value: '2' },
                            { label: 'All digits', value: 'all' },
                        ],
                        default: '1',
                    },
                },
            },
            ageKidsThemeEnabled: {
                label: 'Choose Roblox\'s Age Theme',
                description: [
                    'Lets you pick which Roblox age theme is used across the site.',
                    '**Good to know:** This overrides the other age theme settings.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    ageThemeSelection: {
                        label: 'Theme',
                        description:
                            [
                            'The age theme to use.',
                        ],
                        type: 'select',
                        options: [
                            { label: 'Normal Roblox', value: 'normal' },
                            { label: 'Roblox Kids', value: 'kids' },
                            { label: 'Roblox Select', value: 'select' },
                            {
                                label: 'Roblox Leaked Select (Start Mode)',
                                value: 'startmode',
                            },
                        ],
                        default: 'normal',
                    },
                    ageThemeNavbarEnabled: {
                        label: 'Theme Switcher in the Top Bar',
                        description:
                            [
                            'Adds a top bar button for switching the age theme on the fly.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    ageThemeTextMatch: {
                        label: 'Match the Badge Text to the Theme',
                        description: [
                            'Changes the age badge text next to the Roblox logo to match the theme you picked.',
                            '**Good to know:** This turns off automatically when Custom Age Badge Text is on, since that takes priority.',
                        ],
                        type: 'checkbox',
                        default: true,
                        exclusiveWith: ['ageKidsTextEnabled'],
                    },
                },
            },
            ageKidsTextEnabled: {
                label: 'Custom Age Badge Text',
                description: [
                    'Change the "SELECT" or "KIDS" badge next to the Roblox logo to your own text, or hide it.',
                    '**Good to know:** Works even if you\'re not in those age groups.',
                ],
                type: 'checkbox',
                default: false,
                exclusiveWith: ['ageThemeTextMatch'],
                childSettings: {
                    ageKidsTextInput: {
                        label: 'Badge Text',
                        description: [
                            'The text to show in the badge. Up to 30 characters.',
                            '**Good to know:** Hide the Badge overrides this.',
                        ],
                        type: 'input',
                        default: null,
                    },
                    ageKidsTextPushNavbarEnabled: {
                        label: 'Show the Full Badge Text',
                        description: [
                            'Widens the badge to fit all your text, moving the top bar links over when needed.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    ageKidsTextHiddenEnabled: {
                        label: 'Hide the Badge',
                        description:
                            [
                            'Hides the age group badge completely.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            hideRoFluxSettingsNavbarDropdown: {
                label: 'Remove RoFlux Settings from the Gear Menu',
                description:
                    [
                    'Removes the RoFlux Settings shortcut from the Roblox settings (gear) menu in the top bar.',
                    '**Good to know:** You can still open RoFlux settings from the extension popup.',
                ],
                type: 'checkbox',
                default: false,
            },
            betaProgramsEnabled: {
                label: 'Beta Programs Menu in the Top Bar',
                description:
                    [
                    'Adds a top bar menu for turning the Roblox beta programs you\'re in on or off.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    previousBetaProgramsEnabled: {
                        label: 'Show Ended Beta Programs',
                        description:
                            [
                            'Remembers beta programs you\'ve seen and shows ones Roblox no longer offers as greyed-out entries.',
                        ],
                        type: 'checkbox',
                        default: true,
                        storageKey: 'roflux_previous_beta_programs',
                    },
                },
            },
            transactionsSidebarLinkEnabled: {
                label: 'Add My Transactions to the Sidebar',
                description:
                    [
                    'Adds a My Transactions link under Communities in the Roblox sidebar.',
                ],
                type: 'checkbox',
                default: false,
            },
            quickSearchEnabled: {
                label: 'Smarter Search Suggestions',
                description:
                    [
                    'Adds instant suggestions for users, friends, experiences and items to the search dropdown.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    userSearchEnabled: {
                        label: 'Suggest Users',
                        description:
                            [
                            'Shows the user that matches what you typed.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    gameSearchEnabled: {
                        label: 'Suggest Experiences',
                        description:
                            [
                            'Shows the experience that best matches what you typed.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    friendSearchEnabled: {
                        label: 'Suggest Friends',
                        description:
                            [
                            'Shows the friends that best match what you typed.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    itemSearchEnabled: {
                        label: 'Suggest Limiteds by Short Name',
                        description:
                            [
                            'Shows limiteds whose Rolimons acronym matches what you typed, like 8BRC for the 8-Bit Royal Crown.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            searchHistoryEnabled: {
                label: 'Keep a Search History',
                description:
                    [
                    'Remembers what you search for on Roblox so you can look back at it.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_search_history',
            },
            GroupFundsEnabled: {
                label: 'Show Community Funds from Your Balance',
                description:
                    [
                    'Shows the funds of communities you pick when you click your Robux balance in the top bar.',
                ],
                type: 'checkbox',
                default: false,
                storageKey: 'roflux-group-funds-data',
                childSettings: {
                    GroupFundsNavbarTotalEnabled: {
                        label: 'Add Community Funds to Your Balance',
                        description:
                            [
                            'Shows your Robux and your communities\' funds as one total in the top bar. Click it to see each one separately.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    GroupFindsCombinedEnabled: {
                        label: 'Show a Combined Total Tab',
                        description:
                            [
                            'Adds a tab that shows all your communities\' funds together. Handy if you have a lot of communities.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    GroupFundsIds: {
                        label: 'Communities to Show',
                        description:
                            [
                            'The IDs of the communities whose funds you want to see.',
                        ],
                        type: 'list',
                        default: [''],
                        addButtonText: 'Add Another Community',
                        placeholder: 'Enter Community ID...',
                    },
                },
            },
            incidentTrackingEnabled: {
                label: 'Show RoFlux Status Alerts',
                description: [
                    'Shows a banner when RoFlux or its services are having problems.',
                    '**We don\'t recommend turning this off.**',
                ],
                type: 'checkbox',
                default: true,
            },
            removeDownloadButton: {
                label: 'Remove the Download Button from the Top Bar',
                description: [
                    'Removes the out-of-place download button from the top bar.',
                ],
                type: 'checkbox',
                default: true,
            },
        },
    },
    Miscellaneous: {
        title: 'Miscellaneous',
        settings: {
            browserNotificationsEnabled: {
                label: 'Browser Notifications',
                description:
                    [
                    'Sends you browser notifications for the things you pick below.',
                ],
                type: 'checkbox',
                default: false,
                requiredPermissions: ['notifications'],
                storageKey: ['roflux_notifications_state'],
                childSettings: {
                    tradeNotificationsEnabled: {
                        usesRofluxApi: true,
                        label: 'New Trades',
                        description: [
                            'Notifies you when you receive a new trade.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    friendNotificationsEnabled: {
                        label: 'Pinned Friends Start Playing',
                        description:
                            [
                            'Notifies you when a pinned friend joins an experience.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    priceDropNotificationsEnabled: {
                        label: 'Price Drops',
                        description: [
                            'Notifies you when an item you watch gets cheaper. Click the notification to open the item.',
                            '**Good to know:** Add items with the Watch Price button on their page.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            updateChangelogHeaderEnabled: {
                label: 'Tell Me What\'s New After Updates',
                description: [
                    'Shows a banner at the top of pages after RoFlux updates, linking to what changed.',
                    '**Good to know:** It disappears for good once you close it, open the changelog, or leave it for a minute.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: [
                    'lastSeenChangelogVersion',
                    'updateChangelogHideAt',
                ],
            },
            richRobloxLinksEnabled: {
                label: 'Rich Roblox Links',
                description: [
                    'Turns Roblox links in descriptions into pills with an icon, name and verified badge.',
                    '**Good to know:** Hover a pill to preview the community, user, experience or item.',
                ],
                type: 'checkbox',
                default: true,
            },
            sidebarVerifiedBadgeEnabled: {
                label: 'Show Your Verified Badge Everywhere',
                description: [
                    'Adds your verified badge next to your name in the sidebar and top bar, where Roblox leaves it out.',
                ],
                type: 'checkbox',
                default: false,
                isPermanent: true,
                locked: 'Roblox is adding an official version of this.',
            },
            disableThumbnailBackground: {
                label: 'Remove Backgrounds from Avatar Headshots',
                description: [
                    'Stops profile backgrounds from showing in avatar headshots and other thumbnails.',
                ],
                type: 'checkbox',
                default: false,
            },
            deeplinkLaunchOverrideEnabled: {
                label: 'Launch Roblox Through Deeplinks',
                description: [
                    'Opens Roblox with roblox:// deeplinks every time you join, instead of the normal launcher.',
                    '**Good to know:** This can be less reliable than the normal launcher.',
                ],
                type: 'checkbox',
                default: false,
            },
            disableThumbnailProfileFrame: {
                label: 'Remove Roblox Frames from Avatar Headshots',
                description: [
                    'Stops Roblox\'s profile frames from showing around avatar headshots.',
                ],
                type: 'checkbox',
                default: false,
            },
            ExplorerEnabled: {
                label: 'Explore an Item\'s or Experience\'s Files',
                description: [
                    'Adds an Explorer button to item pages and your own experiences for browsing what\'s inside them.',
                ],
                type: 'checkbox',
                default: true,
            },
            ServerdataEnabled: {
                usesRofluxApi: true,
                label: 'Share Server IDs to Improve Server Stats',
                description: [
                    'Sends the server and place IDs you come across to RoFlux, which powers the Server Uptime and Total Servers features.',
                    '**Good to know:** Keeping this on makes those features more accurate. It uses a bit more data than other features, so turn it off if your internet is limited.',
                ],
                type: 'checkbox',
                default: true,
            },
            ServerdataLegacyEnabled: {
                usesRofluxApi: true,
                label: 'Use the Old Way of Sharing Server Data',
                description: [
                    'Only sends server and place IDs, using the older method.',
                    '**Good to know:** This is experimental and mainly for development.',
                ],
                type: 'checkbox',
                default: false,
            },
            playtimeEnabled: {
                usesRofluxApi: true,
                label: 'Track How Long You Play',
                description: [
                    'Lets RoFlux record how long you play each experience, so you can see your total playtime.',
                    '**Good to know:** Your playtime is stored on RoFlux\'s servers and shows on Home when \'Show Your Playtime on Home\' is on. Only you can see it unless you make it public.',
                ],
                type: 'checkbox',
                default: true,
            },
            loginBannerEnabled: {
                label: 'Confirm You\'re on the Real Roblox Login',
                description: [
                    'Adds a banner to the login page that confirms you\'re on the official Roblox website, to help protect you from fake login pages.',
                ],
                type: 'checkbox',
                default: false,
            },

            legacyThemeSwitcherEnabled: {
                label: 'Bring Back the Old Theme Switcher',
                description: [
                    'Adds the old theme dropdown to Roblox settings.',
                    '**Good to know:** Your theme then sticks across browsers, so you don\'t have to pick it again when you log in somewhere new.',
                ],
                type: 'checkbox',
                default: false,
            },

            modernIconsEnabled: {
                label: 'Use Modern Icons',
                description: [
                    'Replaces Roblox\'s old playing and like icons on the site with the modern ones from the Roblox app.',
                ],
                type: 'checkbox',
                default: true,
                lockedBy: {
                    setting: 'roblox2016ThemeEnabled',
                    reason: 'Turn off the 2016 Roblox Theme to use Modern Icons.',
                },
            },

            cssfixesEnabled: {
                label: 'Fix Roblox Website Issues',
                description: [
                    'Fixes various bugs and awkward design choices on the Roblox website. Pick which fixes to use below.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    giantInvisibleLink: {
                        label: 'Fix Oversized Continue and Favorites Buttons',
                        description: [
                            'Fixes the Continue and Favorites buttons on Home being clickable far beyond where they appear.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    gameTitleIssueEnable: {
                        label: 'Fix Cut-Off Experience Titles',
                        description:
                            [
                            'Fixes the top and bottom of experience titles getting cut off on profiles.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    FixCartRemoveButton: {
                        label: 'Fix the Tiny Remove Button in Your Cart',
                        description:
                            [
                            'Makes the remove button in the shopping cart a normal, clickable size.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    profileUsernameSpacingFixEnabled: {
                        label: 'Keep Profile Usernames Readable',
                        description:
                            [
                            'Stops your username from getting pushed up and squeezed when extensions add things to profiles.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    themeScrollbarFixEnabled: {
                        label: 'Match the Scrollbar to Your Theme',
                        description:
                            [
                            'Fixes the page scrollbar appearing light on dark theme (or dark on light theme), so it blends in.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            eastereggslinksEnabled: {
                label: 'Easter Egg Links',
                description: [
                    'Adds Easter eggs to links around the site that normally don\'t do anything.',
                    '**Good to know:** Some of them take you to other websites.',
                ],
                type: 'checkbox',
                default: true,
            },
            useOldRofluxLogo: {
                label: 'Use the Old RoFlux Logo',
                description:
                    [
                    'Brings back the old RoFlux logo throughout the extension.',
                ],
                type: 'checkbox',
                default: false,
            },
            MemoryleakFixEnabled: {
                label: 'Fix Roblox Memory Leak (Not Recommended)',
                description: [
                    'Tries to stop the Roblox website from using more and more memory as you browse, by loading a blank page between page changes.',
                    '**Good to know:** This can make pages flicker and confuse the back and forward buttons.',
                    '**This isn\'t recommended anymore; Roblox seems to have fixed the memory leak.**',
                ],
                type: 'checkbox',
                default: false,
                locked: "This issue has long since been fixed by Roblox, so the feature isn't needed anymore.",
                isPermanent: true,
                requiredPermissions: ['webNavigation'],
            },
            firstAccountEnabled: {
                label: 'Show If This Is Your First Account',
                description:
                    [
                    'Adds a section to Roblox settings showing whether Roblox considers this the first account you made.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_first_account_cache',
            },
            trustedCreatorEnabled: {
                label: 'Show If You\'re a Trusted Creator',
                description:
                    [
                    'Adds a section to Roblox settings showing whether Roblox has your account in the Trusted Creator Program.',
                ],
                type: 'checkbox',
                default: true,
                storageKey: 'roflux_trusted_creator_cache',
            },
            revertLogo: {
                label: 'Change the Icon Shown When Joining',
                description: [
                    'Changes the icon you see while joining an experience. Use the old icon from before the new app, or any image you like.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    customLogoData: {
                        label: 'Your Custom Icon',
                        description: [
                            'Upload the image to use. Up to 1 MB.',
                        ],
                        type: 'file',
                        default: null,
                        compressSettingName: 'compressCustomLogo',
                        storageKey: 'customLogoData',
                    },
                    compressCustomLogo: {
                        label: 'Shrink Your Custom Icon',
                        description: [
                            'Compresses the image to save space (up to 512px; JPEG for photos, PNG for transparent images).',
                            '**Good to know:** Turn this off to keep full quality and transparency. The image still has to be under 1 MB.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            settingChangeNote: {
                label: 'Tell Me When Settings Change',
                description: [
                    'Lets you know when an update replaces or removes one of your settings.',
                ],
                type: 'checkbox',
                default: false,
            },
            FunStuffEnabled: {
                label: 'Show the Fun Stuff Tab',
                description: [
                    'Shows the Fun Stuff tab in RoFlux settings, with trivia like every Roblox ban length and reason.',
                ],
                type: 'checkbox',
                default: false,
            },
        },
    },
    AntiAccountTracking: {
        title: 'Privacy',
        settings: {
            streamermode: {
                label: 'Streamer Mode',
                description: [
                    'Hides personal info you wouldn\'t want to show by accident, like on a livestream. Pick what to hide below.',
                ],
                type: 'checkbox',
                default: false,
                experimental:
                    "This may cause some issues since it tricks Roblox into thinking your private info is something it isn't.",
                childSettings: {
                    settingsPageInfo: {
                        label: 'Hide Personal Info in Roblox Settings',
                        description: [
                            'Replaces your email, phone number, sessions and account location with \'RoFlux Streamer Mode Enabled\', and completely hides your age group, previous usernames and birthday.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    hideRobux: {
                        label: 'Hide Your Robux Balance',
                        description: [
                            'Shows \'Hidden\' instead of your Robux balance.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    hideRobuxRevealOnClick: {
                        label: 'Click to Reveal Your Robux',
                        description: [
                            'Lets you click your hidden balance to show the real amount and its money estimate.',
                            '**Good to know:** Click again to hide it. It also hides itself again when you reload or leave the page.',
                        ],
                        type: 'checkbox',
                        default: false,
                        condition: {
                            parent: 'hideRobux',
                            value: true,
                            hide: false,
                        },
                    },
                },
            },
            bulkUnblockEnabled: {
                label: 'Unblock Several People at Once',
                description: [
                    'Lets you select and unblock multiple blocked users at once.',
                    '**Good to know:** You\'ll be asked to confirm before anyone is unblocked.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    openBulkUnblockManager: {
                        label: 'Manage Blocked Users',
                        description: [
                            'See everyone you\'ve blocked and pick who to unblock.',
                        ],
                        type: 'button',
                        buttonText: 'Open Manager',
                        event: 'roflux:openBulkUnblock',
                    },
                },
            },
            spoofAsOffline: {
                label: 'Appear Offline (Friends Can Still Join)',
                description: [
                    'Makes you look offline to everyone, while friends can still join you in experiences. Roblox\'s own offline status doesn\'t allow that.',
                    '**Good to know:** Joining an experience replaces this status. It can take a few minutes to show as offline after turning it on.',
                ],
                type: 'checkbox',
                default: false,
                exclusiveWith: [
                    'spoofAsStudio',
                    'spoofAsOnline',
                    'spoofAsGame',
                ],
            },
            spoofAsStudio: {
                label: 'Appear as In Studio',
                description: [
                    'Makes your status show as \'In Studio\' to everyone.',
                    '**Good to know:** Joining an experience replaces this status, and it only works while RoFlux is on and a Roblox page is open.',
                ],
                type: 'checkbox',
                default: false,
                exclusiveWith: [
                    'spoofAsOffline',
                    'spoofAsOnline',
                    'spoofAsGame',
                ],
            },
        },
    },
    FunStuff: {
        title: 'Fun Stuff',
        settings: {
            iconElementUsageDescription: {
                label: 'How to Use Icons',

                description: [
                    'You can use the `<icon>` element to put icons in places',
                    'To use an `<icon>` element simply do the following `<icon>tilt</icon>` <icon>tilt</icon>',
                    'If you want the icon to be filled simply do the following `<icon filled>thumb-up</icon>` <icon filled>thumb-up</icon>',
                    'To use RoFlux icons, simply do the following: `<icon roflux>contributor</icon>` <icon roflux>icon</icon>.',
                    'To use Google Material Icons, simply do the following: `<icon material>bookmark</icon>` <icon material>bookmark</icon>.',
                    'You can also use the `size` property to change the size to a specific css length or even use presets like `x-small`, `small`, `medium`, `large`, `x-large`, and `xx-large`',
                    'You can use the `<icon>` element in the Custom Age Theme Badge Text setting.',
                ],
            },
            bandurationsEnabled: {
                label: 'Every Roblox Ban Length',

                description: [
                    "**This doesn't include voice chat bans.**",
                    "**Any text saying 'Note:' is an extra explanation added by RoFlux.**",
                    '- Banned for 1 Day',
                    '- Banned for 3 Days',
                    '- Banned for 7 Days',
                    '- Banned for 14 Days',
                    '- Account Deleted',
                    '• Warning',
                    '• Banned for 6 Months',
                    '• Banned for 1 Year',
                    "• Note: the things below aren't bans but instead tell you what will happen if you do it again. This doesn't always show when you get banned.",
                    "• The things below are called 'Foreshadow bans'.",
                    '• If you violate the Community Standards again, your account may be suspended in the future. ',
                    '• If you violate the Community Standards again, your account may be suspended for at least 1 day.',
                    '• If you violate the Community Standards again, your account may be suspended for at least 3 days.',
                    '• If you violate the Community Standards again, your account may be suspended for at least 7 days.',
                    '• If you violate the Community Standards again, your account may be permanently banned from Roblox.',
                    '- Note: 2 days, 1 hour, 3 hours, 6 hours and 12 hours bans might not be in use.',
                    '• Banned for 2 Days',
                    '• Banned for 3 Hours',
                    '• Banned for 6 Hours',
                    '• Banned for 12 Hours',
                    '• Banned for 1 Hour',
                    '• Account Terminated',
                    '• Banned for 60 Days',
                ],
                default: null,
            },

            BanReasons: {
                label: 'Every Roblox Ban Reason (Some Censored)',
                description: [
                    '**All ban reasons are 100% confirmed**',
                    '**Keep in mind these are ban reasons, which is basically categories each ban might fall into.**',
                    "**Any text saying 'Note:' is an extra explanation added by RoFlux.**",
                    "- None (Note: Likely used when there isn't a ban reason and instead only a moderator note.)",
                    '- Profanity',
                    '- Harassment',
                    '- Spam',
                    '- Advertisement',
                    '• Scamming',
                    '• Adult Content',
                    '• Inappropriate',
                    '• Privacy',
                    '• Unclassified Mild',
                    '• BlockedContent',
                    '• Minor Swearing',
                    '• Distorted Audio',
                    '• Loud Earbleeders',
                    '• Players Screaming into Microphone',
                    '• Swearing',
                    '• P####graphic Sounds',
                    '• Explicit S##ual References and Innuendo',
                    '• Dr## and Alc###l References',
                    '• Discriminatory or N##i Content',
                    '• Dating Imagery',
                    '• Discriminatory Content',
                    '• Dr##s, Alc###l',
                    '• DMCA',
                    '• Explicit N####y/P##n',
                    '• Gang Images',
                    '• N###s',
                    '• Personal Attack/Harassment/Bullying',
                    '• Red Armbands (Not N###s) ',
                    '• Suggestive/S##ualized Imagery',
                    '• S####de/Self-####',
                    '• Clickbait Ads',
                    '• Inappropriate Content',
                    '• Not Related to Roblox',
                    '• Off-Site Links',
                    '• Hidden Message Clothing',
                    '• None of the Above',
                    '• Account Theft',
                    '• Asset Ownership',
                    '• Billing',
                    '• Compromised Account',
                    '• Copyright/DMCA',
                    '• Derogatory/Harassment',
                    '• Depressive',
                    '• Discriminatory',
                    '• Exploiting',
                    '• Text Filter / Profanity',
                    '• Gr###ing',
                    '• Illicit Substance',
                    '• Malicious',
                    '• Misleading',
                    '• Dating',
                    '• Phishing/Scam',
                    '• Real Info',
                    '• RMT (Note: Real money transaction)',
                    '• S##ual/Adult Content',
                    '• Shock',
                    '• Threats',
                    '• Real-Life Tragedy',
                    '• Politics',
                    '• Encouraging Dangerous Behavior',
                    '• Other',
                    '• Dating and Romantic Content',
                    '• S##ual Content',
                    '• Directing Users Off-Platform',
                    '• Privacy: Asking for PII',
                    '• Privacy: Giving PII',
                    '• Impersonation',
                    '• Extortion and Blackmail',
                    '• Illegal and Regulated Content',
                    '• Misusing Roblox Systems',
                    '• Political Content',
                    '• T###orism/Extremism',
                    '• Child Endangerment',
                    '• Real-Life Threats',
                    '• Cheat and Exploits',
                    '• Seeking S##ual Content',
                    '• Disruptive Audio',
                    '• Contests and Sweepstakes',
                    '• Threats or Abuse of Roblox Employees or Affiliates',
                    '• Roblox Economy',
                    '• IRL Dangerous Activities',
                    '• Intellectual Property Violation',
                    '• Off Platform Speech and Behavior',
                    '• Violent Content and Gore',
                    '• Advertising',
                    '• Chargeback',
                    '• DMCA Early Legal Strike',
                    '• DMCA Final Legal Strike',
                    '• You created or used an account to avoid an enforcement action taken against another account determined from your account information, such as your account email, phone number, or other information (Note: This is not a ban reason; this is a moderator note)',
                    '• Trademark Violation',
                    '• Roblox does not permit using third-parties to buy, sell, or trade Robux, promotional codes that falsely appear to be from Roblox Corporation, or inappropriate use of the community payout system. (Note: This is not a ban reason; this is a moderator note)',
                    "- Note: Fun fact—the 'using third-parties to buy, sell, or trade Robux' moderator notes are called 'Virtual Casino' bans in the code.",
                ],

                default: null,
            },
            appealstuff: {
                label: 'Roblox Appeal Messages',
                description: [
                    '**Appeal Outcomes & Decisions**',
                    '- Appeal denied',
                    '- We have reviewed your appeal. This activity is still in violation of Roblox Community Standards.',
                    '- Appeal accepted',
                    '- We have reviewed your appeal. This activity is not in violation of Roblox Community Standards. Any consequence related to this activity is reversed.',
                    '- We have reviewed your appeal. This activity is still in violation of Roblox Community Standards. However, we’ve updated the violation category.',
                    '**Appeal Instructions & Information**',
                    '- Appeal something not shown',
                    '- Request Appeal',
                    '- Additional info (optional)',
                    '- You can appeal by {date}',
                    '- View past violations and manage your appeals. All content and behavior must adhere to the {link}Roblox Community\nStandards{linkEnd}.',
                    '- Reviews are based on {link}Roblox Community Standards{linkEnd}',
                    '- Learn more about appeals {link}here{linkEnd}.',
                    '**Error Messages & Support Fallbacks**',
                    '- Appeals information not found',
                    '- If you would like to appeal something not shown here please visit {link}Support{linkEnd}',
                    "- You've reached the maximum number of appeals. You may no longer appeal this {assetType}.",
                ],
                default: null,
            },
            captcha: {
                label: 'Everywhere Roblox Shows a Captcha',
                description: [
                    "Roblox, I'm still mad that you denied my captcha bypass just to fix it a few weeks later 😡😡😡😡😡",
                    '- sign up',
                    '- login',
                    '- change password',
                    '- redeeming a gift card',
                    '- submitting a support ticket',
                    '- buying an item (speculation, might have been removed)',
                    '- posting on a group wall (likely gonna be the same for group forum posts)',
                    '- joining a group',
                    "- 'generic challenge'—no idea what they mean by that.",
                    '- following a user',
                    "- uploading 'clothing asset'—could also be the same for any asset, but I'm unsure.",
                    '- posting a comment on an asset (comments on assets have been removed)',
                ],
                default: null,
            },
        },
    },
    WebsiteCustomization: {
        title: 'Website Customization',
        settings: {
            rofluxLook: {
                label: 'Site Layout',
                description: [
                    'Changes the layout of the whole site, not just its colors.',
                    '**RoFlux look:** a slimmer sidebar, a centered search bar with Ctrl K, and pages laid out in rounded panels with one tab bar.',
                    '**Roblox look:** the site as Roblox made it.',
                    'Classic Roblox is in **2016 Roblox Look** below, or pick it from Choose your look.',
                ],
                type: 'select',
                options: [
                    { label: 'Roblox look', value: 'roblox' },
                    { label: 'RoFlux look', value: 'flux' },
                ],
                default: 'roblox',
            },
            rofluxLookPicker: {
                label: 'Choose your look',
                description: [
                    'Opens the picker that shows all three looks side by side.',
                ],
                type: 'button',
                buttonText: 'Open',
                event: 'roflux:openLookPicker',
            },
            robloxLookPreset: {
                label: 'Look Preset',
                description: [
                    'Recolors all of Roblox in one click: backgrounds, cards, text, links and buttons.',
                    '**Good to know:** Works in both Roblox dark and light mode. Colors you set in Custom Theme Colors are added on top, and every preset is also listed there to tweak.',
                ],
                type: 'select',
                options: [
                    { label: 'Off', value: 'off' },
                    { label: 'Frost (night blue)', value: 'frost' },
                    { label: 'Midnight (true black)', value: 'midnight' },
                    { label: 'Aurora (deep teal)', value: 'aurora' },
                    { label: 'Neon Night (purple)', value: 'neon-night' },
                    { label: 'Ember (warm dark)', value: 'ember' },
                    { label: 'Forest (green dark)', value: 'forest' },
                    { label: 'Cloud (clean light)', value: 'cloud' },
                    { label: 'Sakura (soft pink light)', value: 'sakura' },
                ],
                default: 'off',
            },
            robloxGameCardSize: {
                label: 'Game Card Size',
                description: [
                    'Makes experience cards smaller, so you see more at once, or larger, so thumbnails are easier to see.',
                ],
                type: 'select',
                options: [
                    { label: 'Default', value: 'default' },
                    { label: 'Small', value: 'small' },
                    { label: 'Large', value: 'large' },
                ],
                default: 'default',
            },
            robloxCornerStyle: {
                label: 'Corner Style',
                description: [
                    'Rounds the corners of thumbnails, cards and buttons across Roblox.',
                ],
                type: 'select',
                options: [
                    { label: 'Default', value: 'default' },
                    { label: 'Soft', value: 'soft' },
                    { label: 'Round', value: 'round' },
                ],
                default: 'default',
            },
            CustomThemeBackgroundEnabled: {
                label: 'Custom Background Image',
                description:
                    [
                    'Puts your own background image behind the Roblox website.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    customBackgroundImage: {
                        label: 'Background Image',
                        type: 'backgroundImage',
                        default: DEFAULT_BACKGROUND_IMAGE,
                        hidden: true,
                    },
                    openCustomThemeBackground: {
                        label: 'Adjust Your Background',
                        description:
                            [
                            'Change the image\'s opacity, blur, position, size and more.',
                        ],
                        type: 'button',
                        buttonText: 'Edit',
                        event: 'roflux:openCustomThemeBackground',
                    },
                },
            },
            roblox2016ThemeEnabled: {
                label: '2016 Roblox Look',
                description: [
                    'Makes the website look like Roblox in 2016, based on Roblox\'s archived 2016 styles.',
                    '**Good to know:** 2016 had no dark mode, so this always uses the light look. It\'s close to the original but not identical everywhere.',
                    '**YOU MAY ENCOUNTER BUGS**',
                ],
                type: 'checkbox',
                default: false,
                experimental: 'May have bugs',
            },
            CustomThemeVariablesEnabled: {
                label: 'Custom Theme Colors',
                description: [
                    'Use any Roblox theme, like Nebula Drift, and change the colors Roblox uses for its themes.',
                    '**Good to know:** Roblox Plus themes work for free, without a subscription. Any colors you change are added on top, in both dark and light mode.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    customThemeVariables: {
                        label: 'Themes',
                        type: 'themeVariables',
                        default: DEFAULT_THEME_VARIABLES,
                    },
                    customThemeVariableSaved: {
                        label: 'Your Saved Themes',
                        type: 'savedThemeVariables',
                        default: [],
                        hidden: true,
                    },
                },
            },
            customRobloxBannerEnabled: {
                label: 'Replace the Roblox Logo',
                description: [
                    'Replaces the Roblox logo in the top-left of the top bar with an image from a link you provide. GIFs work too.',
                    '**Good to know:** A square 256×256 PNG or WebP with transparency looks best. Use "https://www.roblox.com/images/roblox_logo.png" to get the old Roblox logo back!',
                ],
                type: 'checkbox',
                default: false,
                storageKey: [
                    'customRobloxBannerImageUrl',
                    'customRobloxBannerImage',
                    'customRobloxBannerPositionX',
                    'customRobloxBannerPositionY',
                    'customRobloxBannerZoom',
                ],
                childSettings: {
                    customRobloxBannerImageUrl: {
                        label: 'Logo Image Link',
                        description: [
                            'A direct link to the image you want to use.',
                        ],
                        type: 'input',
                        inputType: 'url',
                        inputWidth: '280px',
                        placeholder: 'https://example.com/banner.png',
                        trim: true,
                        validateHttpUrl: true,
                        imageUrlPreview: true,
                        default: null,
                    },
                    customRobloxBannerFitMode: {
                        label: 'How the Image Fits',
                        description: [
                            '**Contain** keeps the whole image visible.',
                            '**Cover** fills the space and keeps the image\'s shape.',
                            '**Stretch** fills Roblox\'s whole logo area and may squash the image.',
                        ],
                        type: 'select',
                        options: [
                            { label: 'Contain', value: 'contain' },
                            { label: 'Cover', value: 'cover' },
                            { label: 'Stretch', value: 'stretch' },
                        ],
                        default: 'contain',
                    },
                    customRobloxBannerPositionControls: {
                        label: 'Image Position',
                        description: [
                            'Moves the image inside the logo area. Most useful in Cover mode.',
                        ],
                        type: 'buttonGroup',
                        buttons: [
                            {
                                text: '↑',
                                event: 'roflux:customRobloxBannerMoveUp',
                            },
                            {
                                text: '↓',
                                event: 'roflux:customRobloxBannerMoveDown',
                            },
                            {
                                text: '←',
                                event: 'roflux:customRobloxBannerMoveLeft',
                            },
                            {
                                text: '→',
                                event: 'roflux:customRobloxBannerMoveRight',
                            },
                            {
                                text: 'Center',
                                event: 'roflux:customRobloxBannerCenter',
                            },
                            {
                                text: 'Zoom In',
                                event: 'roflux:customRobloxBannerZoomIn',
                            },
                            {
                                text: 'Zoom Out',
                                event: 'roflux:customRobloxBannerZoomOut',
                            },
                        ],
                    },
                    customRobloxBannerPositionX: {
                        label: 'Left / Right Position',
                        description:
                            [
                            'Moves the image left or right. 50 is centered.',
                        ],
                        type: 'number',
                        min: 0,
                        max: 100,
                        step: 1,
                        default: 50,
                        hidden: true,
                    },
                    customRobloxBannerPositionY: {
                        label: 'Up / Down Position',
                        description:
                            [
                            'Moves the image up or down. 50 is centered.',
                        ],
                        type: 'number',
                        min: 0,
                        max: 100,
                        step: 1,
                        default: 50,
                        hidden: true,
                    },
                    customRobloxBannerZoom: {
                        label: 'Zoom',
                        description:
                            [
                            'How much to zoom the image, in percent. 100 is normal size.',
                        ],
                        type: 'number',
                        min: 25,
                        max: 300,
                        step: 10,
                        default: 100,
                        hidden: true,
                    },
                },
            },
            cursorBuddyEnabled: {
                label: 'Cursor Buddy',
                description: [
                    'A cute little cat follows your cursor around Roblox.',
                    'Based on oneko - https://github.com/adryd325/oneko.js',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    cursorBuddySize: {
                        label: 'Buddy Size',
                        description: [
                            'How big your buddy looks.',
                        ],
                        type: 'input',
                        inputType: 'number',
                        min: 24,
                        max: 128,
                        step: 1,
                        default: 32,
                    },
                    cursorBuddyFollowSpeed: {
                        label: 'Buddy Speed',
                        description:
                            [
                            'How quickly your buddy follows your cursor.',
                        ],
                        type: 'input',
                        inputType: 'number',
                        min: 40,
                        max: 600,
                        step: 10,
                        default: 240,
                    },
                },
            },
            customScrollbarEnabled: {
                label: 'Customize the Scrollbar',
                description: [
                    'Change how scrollbars look on Roblox.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    customScrollbarHide: {
                        label: 'Hide the Scrollbar',
                        description: [
                            'Hides scrollbars completely. You can still scroll.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                    customScrollbarWidth: {
                        label: 'Width',
                        description:
                            [
                            'Scrollbar width in pixels (1–24).',
                        ],
                        type: 'input',
                        inputType: 'number',
                        min: 1,
                        max: 24,
                        default: 8,
                    },
                    customScrollbarRadius: {
                        label: 'Corner Roundness',
                        description:
                            [
                            'How rounded the scrollbar corners are, in pixels (0–24).',
                        ],
                        type: 'input',
                        inputType: 'number',
                        min: 0,
                        max: 24,
                        default: 8,
                    },
                    customScrollbarThumbColor: {
                        label: 'Handle Color',
                        description:
                            [
                            'The color of the part you drag.',
                        ],
                        type: 'color',
                        default: '#4f545c',
                    },
                    customScrollbarTrackColor: {
                        label: 'Track Color',
                        description:
                            [
                            'The color behind the scrollbar.',
                        ],
                        type: 'color',
                        default: '#202124',
                    },
                },
            },

            customFaviconEnabled: {
                label: 'Change the Tab Icon',
                description: [
                    'Replaces the little icon on your browser tab with an image from a link you provide.',
                    '**Good to know:** A square 256×256 PNG, WebP or SVG works best. Use "https://static.wikia.nocookie.net/logopedia/images/b/b7/ROBLOX_2006-2009.svg" to get the old Roblox icon back!',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    customFaviconUrl: {
                        label: 'Tab Icon Image Link',
                        description: [
                            'A direct link to the image you want to use.',
                        ],
                        type: 'input',
                        inputType: 'url',
                        inputWidth: '280px',
                        placeholder: 'https://example.com/favicon.png',
                        trim: true,
                        validateHttpUrl: true,
                        imageUrlPreview: true,
                        default: null,
                    },
                },
            },
            Customfont: {
                label: 'Use a Custom Font',
                description: [
                    'Changes the font used across the Roblox website.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    Customfontlink: {
                        label: 'Google Fonts Link',
                        description: [
                            'Find fonts at https://fonts.google.com/',
                            'The link should look like "https://fonts.google.com/specimen/Comic+Neue"',
                        ],
                        type: 'input',
                        default: null,
                        placeholder: 'Enter Font Link here...',
                    },
                },
            },
        },
    },
    Play: {
        title: 'Roblox Website Client',
        settings: {
            webclientinfo: {
                label: 'About the Roblox Web Client',
                description: [
                    'The Roblox web client runs Roblox right inside the website.',
                    'It\'s still experimental and not available to everyone yet.',
                    '**Good to know:** It isn\'t meant to replace the normal Roblox app. It\'s an alternative for devices that can\'t run it, like Chromebooks.',
                ],
            },

            serverLocationOverlayEnabled: {
                usesRofluxApi: true,
                label: 'Show Server Info in the Web Client',
                description: [
                    'Shows a notification on play.roblox.com with the location, version and channel of the server you joined.',
                    '**Good to know:** Click the notification or press F3 to open an overlay with the same info.',
                ],
                type: 'checkbox',
                default: true,
            },
            webClientSidebarLinkEnabled: {
                label: 'Add Web Client to the Sidebar',
                description:
                    [
                    'Adds a Web Client link under Communities in the Roblox sidebar that opens Crossroads in the web client.',
                ],
                type: 'checkbox',
                default: false,
            },
            cloudPlayEnabled: {
                label: 'Play Through Roblox Cloud Gaming',
                description: [
                    'Adds a page at roblox.com/cloudplay that streams an experience from Roblox\'s cloud gaming servers into your browser, as the device type you choose.',
                    '**Good to know:** Roblox cloud gaming is still in development, so keyboard controls are limited and you may run into bugs.',
                ],
                type: 'checkbox',
                default: false,
                storageKey: 'rofluxCloudPlayDevice',
                experimental: 'Roblox cloud gaming is unfinished.',
                childSettings: {
                    cloudPlaySidebarLinkEnabled: {
                        label: 'Add Cloud Play to the Sidebar',
                        description: [
                            'Adds a Cloud Play link under Communities in the Roblox sidebar.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
        },
    },
    PublicDeveloper: {
        title: 'Developer',
        settings: {
            exportSettings: {
                label: 'Back Up Your RoFlux Settings',
                description: [
                    'Export your RoFlux settings to a JSON file, or import them from one.',
                    '**Good to know:** Handy before reinstalling or when moving to a new browser.',
                ],
                type: 'buttonGroup',
                buttons: [
                    {
                        id: 'export-roflux-settings',
                        text: 'Export Settings',
                    },
                    {
                        id: 'import-roflux-settings',
                        text: 'Import Settings',
                    },
                ],
            },
            EnableRobloxApiDocsv2: {
                label: 'Roblox API Docs',
                description: [
                    'Adds documentation for Roblox and RoFlux APIs at https://www.roblox.com/docs, including Roblox APIs that aren\'t officially documented.',
                    'All Roblox APIs were documented by [Cam](https://www.roblox.com/users/4866259395/profile)',
                ],
                type: 'checkbox',
                default: true,
                locked: 'Temporarily disabled while the API Docs feature is being rebuilt.',
                isPermanent: false,
                childSettings: {
                    apiDocsSidebarLinkEnabled: {
                        label: 'Add API Docs to the Sidebar',
                        description:
                            [
                            'Adds an API Docs link under Communities in the Roblox sidebar.',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            serverControlsEnabled: {
                label: 'Manage Your Experience\'s Servers',
                description: [
                    'Adds server actions to the menu on pages of experiences you manage.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    serverControlsRestartEnabled: {
                        label: 'Restart Outdated Servers',
                        description: [
                            'Closes servers running an old version and moves players to the latest one.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                    serverControlsShutdownEnabled: {
                        label: 'Shut Down All Servers',
                        description: [
                            'Closes every server of the experience, including ones already on the latest version.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            viewIdEnabled: {
                label: 'Show Items Inside a Bundle and Their IDs',
                description:
                    [
                    'Lists every item inside a bundle, along with its ID.',
                ],
                type: 'checkbox',
                default: false,
                requiredPermissions: ['contextMenus'],
            },
            copyIdEnabled: {
                label: 'Copy IDs from the Right-Click Menu',
                description:
                    [
                    'Adds Copy ID to the right-click menu on links, so you don\'t have to open them and copy the ID from the address.',
                ],
                type: 'checkbox',
                default: false,
                requiredPermissions: ['contextMenus'],
            },
            copyUniverseIdEnabled: {
                label: 'Copy Universe IDs from the Right-Click Menu',
                description:
                    [
                    'Adds Copy Universe ID to the right-click menu on experience links.',
                ],
                type: 'checkbox',
                default: false,
                requiredPermissions: ['contextMenus'],
            },
            DownloadCreateEnabled: {
                label: 'Download Assets from the Creator Hub',
                description:
                    [
                    'Adds a download button to create.roblox.com for assets like meshes, images and audio.',
                ],
                type: 'checkbox',
                default: true,
                childSettings: {
                    downloadUseAssetNameEnabled: {
                        label: 'Name Downloads After the Asset',
                        description: [
                            'Uses the asset\'s name for the file instead of its ID.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            AnimatedImageGifPreviewEnabled: {
                label: 'Preview Animated Images',
                description: [
                    'Animated image pages normally show a blank preview. This loads the image as a GIF so you can see it.',
                ],
                type: 'checkbox',
                default: true,
            },
            FavoriteAssetEnabled: {
                label: 'Favorite Assets in the Creator Store',
                description: [
                    'Adds a Favorite button to Creator Store assets like decals and models.',
                ],
                type: 'checkbox',
                default: true,
            },
            DownloadVersionHistoryEnabled: {
                label: 'Download Old Place Versions',
                description: [
                    'Adds a download button to each entry on a place\'s version history page.',
                ],
                type: 'checkbox',
                default: true,
            },
            offSaleCreatePageEnabled: {
                label: 'View Off-Sale Creator Store Pages',
                description: [
                    'Lets you open Creator Store pages that would normally show as not found, like off-sale assets.',
                ],
                type: 'checkbox',
                default: true,
            },
        },
    },

    Developer: {
        title: 'RoFlux Developer',
        settings: {
            info: {
                label: 'RoFlux Developer Settings',
                description: [
                    'These are mostly for building and testing RoFlux. If you\'re not sure what something does, leave it alone.',
                ],
                type: 'yay',
            },
            spoofAsGame: {
                label: 'Pretend You\'re Playing an Experience',
                description: [
                    'Makes your status show you playing the experience you set below.',
                    'Roblox has been ghosting my report on this silly for MONTHS.......',
                ],
                type: 'checkbox',
                default: false,
                allowedUserIds: ['6200924900'],
                exclusiveWith: ['spoofAsOffline', 'spoofAsStudio'],
                childSettings: {
                    spoofAsGamePlaceId: {
                        label: 'Place ID',
                        description: [
                            'The place ID of the experience to show.',
                        ],
                        type: 'input',
                        default: null,
                        placeholder: 'Enter Place ID here...',
                    },
                    spoofAsGameUniverseId: {
                        label: 'Universe ID',
                        description: [
                            'The universe ID of the experience to show.',
                        ],
                        type: 'input',
                        default: null,
                        placeholder: 'Enter Universe ID here...',
                    },
                },
            },
            alwaysShowDeveloperSettings: {
                label: 'Always Show the Developer Tab',
                description: [
                    'Keeps the RoFlux Developer tab visible, so you don\'t have to do the Easter egg every time.',
                ],
                type: 'checkbox',
                default: false,
            },
            overwriteRemoteSettingLocks: {
                label: 'Ignore Remotely Disabled Settings',
                description: [
                    'Keeps features on even when RoFlux turns them off remotely.',
                    '**Good to know:** For testing only. This can turn on unstable features.',
                ],
                type: 'checkbox',
                default: false,
            },
            channelOverlayEnabled: {
                label: 'Web Client Channel Overlay',
                description: [
                    'Shows an overlay on play.roblox.com with your channel, which you can change.',
                    '**Good to know:** It opens automatically on play.roblox.com. Press F2 to show or hide it.',
                    '**CHANNEL SWITCHER IS USE AT YOUR OWN RISK** as I wasn\'t able to get a clear answer if this was 100% allowed or not from Roblox.',
                ],
                type: 'checkbox',
                default: false,
            },
            forceGuidelinesPopup: {
                label: 'Always Show the Guidelines',
                description: [
                    'Shows the RoFlux Guidelines every time you use a feature that needs them, even if you already agreed.',
                ],
                type: 'checkbox',
                default: false,
            },
            debugOverlayEnabled: {
                label: 'Debug Overlay',
                description: [
                    'Shows an overlay with performance, loading and graphics info.',
                    '**Good to know:** Press F3 to show or hide it.',
                ],
                type: 'checkbox',
                default: false,
            },
            alwaysShowAccountStandingTab: {
                label: 'Always Show the Account Standing Tab',
                description: [
                    'Shows the Account Standing tab even when your account has never had a RoFlux moderation action.',
                ],
                type: 'checkbox',
                default: false,
            },
            profileTestTabEnabled: {
                label: 'Add a Test Tab to Profiles',
                description: [
                    'Adds a tab with the text "test" to profiles.',
                ],
                type: 'checkbox',
                default: false,
            },
            EnablebannerTest: {
                label: 'Show a Test Banner',
                description: [
                    'Adds a test banner to experience pages.',
                ],
                type: 'checkbox',
                default: false,
            },
            impersonateRobloxStaffSetting: {
                label: 'Show Roblox\'s Impersonate User Option',
                description: [
                    'Shows the \'Impersonate User\' option Roblox uses internally on profiles.',
                    '**Good to know:** Pressing it just shows an error unless you\'re authorized to use it.',
                ],
                deprecated: 'Roblox removed it with the new profile overhaul',
                locked: 'This internal Roblox feature was removed during the profile page redesign.',
                isPermanent: true,
                type: 'checkbox',
                default: false,
            },
            EarlyAccessProgram: {
                label: 'Show the Early Access Program Screen',
                description: [
                    'Makes Roblox think you\'re in an early access program, so its early access screen shows up in your settings.',
                    '**Good to know:** This doesn\'t let you join programs you weren\'t invited to, and it replaces any early access programs you\'re already in.',
                ],
                type: 'checkbox',
                default: false,
            },
            fakePreviousBetaProgramEnabled: {
                label: 'Add a Fake Ended Beta Program',
                description: [
                    'Adds a fake ended beta program to the beta programs menu for testing.',
                    '**Good to know:** Needs Show Ended Beta Programs turned on.',
                ],
                type: 'checkbox',
                default: false,
            },
            showUserAgeEnabled: {
                label: 'Show Friends\' Age Ranges',
                description:
                    [
                    'Shows the age range of the accounts on your friends list.',
                ],
                type: 'checkbox',
                default: false,
                locked: "This was made when Roblox decided it was a good idea to leak everyone's age range. It was only made to shed light on the issue, which has now been resolved.",
                isPermanent: true,
            },
            EnableVideoTest: {
                label: 'Trailer Video Test Page',
                description: [
                    'Adds a test page for non-YouTube experience trailers at https://www.roblox.com/videotest, since that\'s normally only supported in the app.',
                ],
                type: 'checkbox',
                default: false,
            },
            privateApiDocsEnabled: {
                label: 'Private RoFlux API Docs',
                description: [
                    'Adds RoFlux API documentation at https://www.roblox.com/roflux-api-docs.',
                    '**Good to know:** The docs load from RoFlux and only work for accounts with access.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    privateApiDocsSidebarLinkEnabled: {
                        label: 'Add RoFlux API to the Sidebar',
                        description:
                            [
                            'Adds a RoFlux API link under Communities in the Roblox sidebar.',
                        ],
                        type: 'checkbox',
                        default: true,
                    },
                },
            },
            onboardingShown: {
                label: 'Welcome Screen Already Shown',
                description: [
                    'Turn this off to see RoFlux\'s welcome screen again.',
                ],
                type: 'checkbox',
                default: false,
            },
            simulateRoFluxServerErrors: {
                label: 'Simulate RoFlux Server Errors',
                description: [
                    'Pretends RoFlux\'s servers are down, to test how the extension handles it.',
                ],
                type: 'checkbox',
                default: false,
            },
            simulateRoFluxApiTimeout: {
                label: 'Simulate a Slow Region Search',
                description: [
                    'Makes the preferred region search wait the full 5 seconds without finding a server, then fall back to searching on your device. Useful for testing that fallback.',
                ],
                type: 'checkbox',
                default: false,
            },
            simulateRobloxJoinErrors: {
                label: 'Simulate Roblox Join Errors',
                description: [
                    'Pretends the Roblox join service has network errors, to test how failed joins are handled.',
                ],
                type: 'checkbox',
                default: false,
                childSettings: {
                    simulateRobloxJoinHttpErrors: {
                        label: 'Simulate Roblox Join Server Errors (500)',
                        description: [
                            'Pretends the Roblox join service returns server errors (HTTP 500).',
                        ],
                        type: 'checkbox',
                        default: false,
                    },
                },
            },
            forceReviewPopup: {
                label: 'Always Show the Review Popup',
                description: [
                    'Shows the review popup every time it\'s triggered, ignoring its usual requirements. For testing.',
                ],
                type: 'checkbox',
                default: false,
            },
            forceRegionDonationPopup: {
                label: 'Always Show the Region Donation Popup',
                description: [
                    'Shows the region selector donation popup every time it\'s triggered, ignoring donor and timing rules. For testing.',
                ],
                type: 'checkbox',
                default: false,
            },
            forceFeatureStatusPrompt: {
                label: 'Always Show the Feature Status Notice',
                description: [
                    'Shows the notice for experimental, beta or deprecated features every time you turn one on. For testing.',
                ],
                type: 'checkbox',
                default: false,
            },
            importCustomFramePreview: {
                label: 'Preview Your Own Profile Frame',
                description: [
                    'Pick a frame image to preview on your own profile. Frames are about 3:1 images with a thin transparent edge.',
                    '**Good to know:** The preview only lasts until you reload or leave the page, and only you can see it.',
                ],
                type: 'button',
                buttonText: 'Import Frame',
                event: 'roflux:importCustomFramePreview',
            },
            importCustomBorderPreview: {
                label: 'Preview Your Own Avatar Border',
                description: [
                    'Pick a square border image to preview around your avatar on your own profile.',
                    '**Good to know:** The preview only lasts until you reload or leave the page, and only you can see it.',
                ],
                type: 'button',
                buttonText: 'Import Border',
                event: 'roflux:importCustomBorderPreview',
            },
            rendererDeveloperToggles: {
                label: '3D Viewer Developer Options',
                type: 'checkbox',
                default: false,
            },
            forceFallbackAuth: {
                label: 'Use the Backup Sign-In Method',
                description: [
                    'Uses RoFlux\'s backup verification instead of OAuth.',
                    '**Good to know:** The backup method is for when OAuth doesn\'t work.',
                ],
                type: 'checkbox',
                default: false,
            },
            profile3DRenderBypassCheck: {
                label: 'Skip the 3D Graphics Check',
                description: [
                    'Turns on the 3D profile viewer even if your device failed the graphics check.',
                    '**Good to know:** Only use this if 3D was turned off because of graphics issues and you want to try anyway.',
                ],
                type: 'checkbox',
                default: false,
            },
            disablePrivateGameRedirection: {
                label: 'Stay on the Private Experience Viewer',
                description: [
                    'Stops RoFlux from sending you to the normal experience page when the experience you\'re viewing turns out to be public.',
                ],
                type: 'checkbox',
                default: false,
            },
            localStorageUsage: {
                label: 'Show How Much Storage RoFlux Uses',
                description: [
                    'Shows how much of your browser\'s local storage RoFlux is using.',
                ],
                type: 'button',
                buttonText: 'Calculate Storage',
                event: 'roflux:showLocalStorageUsage',
            },
            verboseDebug: {
                label: 'Detailed Debug Logs',
                description: [
                    'Logs extra debugging information to the console.',
                ],
                type: 'checkbox',
                default: false,
                experimental:
                    "This feature isn't yet widely used within RoFlux.",
            },
        },
    },
};
