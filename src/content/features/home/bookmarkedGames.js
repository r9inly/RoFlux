import {
    getUniversesDetails,
    getUniversesVotes,
} from '../../core/apis/games.js';
import { observeElement } from '../../core/observer.js';
import { settings } from '../../core/settings/getSettings.js';
import { createDropdown } from '../../core/ui/dropdown.js';
import {
    bookmarkLabel,
    getBookmarkState,
    subscribeBookmarks,
    init as initBookmarks,
} from '../games/gameBookmarks.js';
import { DEFAULT_CATEGORY_ID } from '../../../shared/gameBookmarks.js';

const TOPIC_ID = 10000013059;
const SUB_ID = 'roflux-bookmarked-games';
const HEADER_SELECTOR =
    '#HomeContainer .home-sort-header-container, #HomeContainer .game-sort-header-container, #HomeContainer .container-header, #HomeContainer .roflux-sdui-extra-row [data-testid="section-header"]';
let initialized = false;
let selectedCategory = 'all';
let generation = 0;
let games = [];
let lastIds = '';
let emptyFilter = false;
const renderedContainers = new WeakSet();

function publish() {
    const state = getBookmarkState();
    const filtered = games.filter(
        (game) =>
            selectedCategory === 'all' ||
            state.bookmarks[game.universeId]?.categoryIds.includes(
                selectedCategory,
            ),
    );
    emptyFilter = filtered.length === 0 && games.length > 0;
    const displayed = emptyFilter ? games : filtered;
    document.dispatchEvent(
        new CustomEvent('roflux-home-extra-sorts', {
            detail: {
                source: SUB_ID,
                sorts: [
                    {
                        topic: bookmarkLabel('topic'),
                        topicId: TOPIC_ID,
                        subId: SUB_ID,
                        treatmentType: 'Carousel',
                        numberOfRows: 1,
                        topicLayoutData: { hideSeeAll: 'true', linkPath: '' },
                        rofluxKeepEmpty: true,
                        rofluxPlaceholder: {
                            title: bookmarkLabel('noneYet'),
                        },
                        games: displayed,
                        recommendationList: displayed.map((game) => ({
                            contentType: 'Game',
                            contentId: game.universeId,
                            contentStringId: '',
                            contentMetadata: {},
                            analyticsData: {},
                        })),
                        nextPageTokenForTopic: null,
                        analyticsData: {},
                    },
                ],
            },
        }),
    );
    enhanceHeaders();
}

async function refresh() {
    const version = ++generation;
    const state = getBookmarkState();
    if (
        selectedCategory !== 'all' &&
        !state.categories.some((category) => category.id === selectedCategory)
    )
        selectedCategory = 'all';
    const ids = Object.keys(state.bookmarks).sort();
    if (lastIds === ids.join(',') && games.length) {
        publish();
        return;
    }
    const nextGames = [];
    for (let i = 0; i < ids.length; i += 50) {
        const chunk = ids.slice(i, i + 50).map(Number);
        const [details, votes] = await Promise.all([
            getUniversesDetails(chunk),
            getUniversesVotes(chunk),
        ]);
        const votesById = new Map(votes.map((vote) => [vote.universeId, vote]));
        for (const game of details) {
            const vote = votesById.get(game.id);
            nextGames.push({
                ...game,
                universeId: game.id,
                playerCount: game.playing,
                totalUpVotes: vote?.upVotes || 0,
                totalDownVotes: vote?.downVotes || 0,
            });
        }
    }
    if (version !== generation) return;
    games = nextGames;
    lastIds = ids.join(',');
    publish();
}

function enhanceHeaders() {
    for (const header of document.querySelectorAll(HEADER_SELECTOR)) {
        const sduiRow = header.closest('.roflux-sdui-extra-row');
        if (sduiRow) {
            if (sduiRow.dataset.rofluxSortSubId !== SUB_ID) continue;
        } else if (!header.textContent.includes(bookmarkLabel('topic'))) {
            continue;
        }
        const wrapper =
            sduiRow || header.closest('.game-sort-carousel-wrapper');
        if (wrapper) {
            wrapper.classList.toggle('roflux-bookmarks-empty', emptyFilter);
            let empty = wrapper.querySelector(
                '.roflux-bookmarks-empty-message',
            );
            if (!empty) {
                empty = document.createElement('p');
                empty.className = 'roflux-bookmarks-empty-message';
                empty.textContent = bookmarkLabel('empty');
                empty.setAttribute('role', 'status');
                wrapper.append(empty);
            }
            empty.hidden = !emptyFilter;
        }
        header.classList.add('roflux-bookmarked-games-header');
        const signature = JSON.stringify(getBookmarkState().categories);
        const existing = header.querySelector('.roflux-bookmark-filter');
        if (existing?.dataset.categories === signature) {
            existing._rofluxSetValue?.(selectedCategory);
            continue;
        }
        existing?._rofluxDestroy?.();
        const dropdown = createDropdown({
            items: [
                { value: 'all', label: bookmarkLabel('all') },
                ...getBookmarkState().categories.map((category) => ({
                    value: category.id,
                    label: filterLabel(category.id),
                })),
            ],
            initialValue: selectedCategory,
            onValueChange: (value) => {
                selectedCategory = value;
                publish();
            },
        });
        const filter = dropdown.element;
        filter.dataset.categories = signature;
        filter.classList.add('roflux-bookmark-filter');
        filter._rofluxSetValue = dropdown.setValue;
        filter._rofluxDestroy = dropdown.destroy;
        dropdown.trigger.setAttribute('aria-label', bookmarkLabel('title'));
        header.append(filter);
    }
}

function filterLabel(categoryId) {
    if (categoryId === 'all') return bookmarkLabel('all');
    const category = getBookmarkState().categories.find(
        (item) => item.id === categoryId,
    );
    if (category?.id === DEFAULT_CATEGORY_ID)
        return bookmarkLabel('uncategorized');
    return category?.name || bookmarkLabel('all');
}

export async function init() {
    if (initialized) return;
    initialized = true;
    if ((await settings.gameBookmarksEnabled) === false) return;
    await initBookmarks();
    subscribeBookmarks(() => {
        refresh().catch(console.warn);
    });
    observeElement(HEADER_SELECTOR, enhanceHeaders, { multiple: true });
    observeElement(
        '#HomeContainer [data-testid="text-icon-row-text"]',
        enhanceHeaders,
        { multiple: true },
    );
    observeElement(
        '#HomeContainer a.game-card-link',
        (card) => {
            const container = card.closest('#HomeContainer');
            if (renderedContainers.has(container)) return;
            renderedContainers.add(container);
            requestAnimationFrame(() =>
                document.dispatchEvent(
                    new CustomEvent('roflux-home-rendered'),
                ),
            );
        },
        { multiple: true },
    );
    await refresh();
}
