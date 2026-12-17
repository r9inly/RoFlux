// uptime filters

import { observeElement } from '../../../observer.js';
import { callRobloxApiJson } from '../../../api.js';
import { createDropdown } from '../../../ui/dropdown.js';
import { addTooltip } from '../../../ui/tooltip.js';
import { ts } from '../../../locale/i18n.js';
import {
    isServerApiDisabled,
    onServerApiDisabled,
    applyDisabledFilterStyle,
} from './apiStatus.js';

let isInitialized = false;
let currentDropdownInstance = null;
let currentCursor = null;

const LABELS = {
    newest: ts('serverFilters.newest'),
    oldest: ts('serverFilters.oldest'),
};

function getPlaceIdFromUrl() {
    try {
        const match = window.location.href.match(/\/games\/(\d+)/);
        return match ? match[1] : null;
    } catch {
        return null;
    }
}

async function fetchUptimeServers(value, cursor = null) {
    const placeId = getPlaceIdFromUrl();
    if (!placeId) {
        console.error('RoFlux UptimeFilters: Could not determine Place ID.');
        return null;
    }

    const limit = 10;
    let endpoint =
        value === 'oldest'
            ? `/v1/servers/oldest?place_id=${placeId}&limit=${limit}`
            : `/v1/servers/newest?place_id=${placeId}&limit=${limit}`;

    if (cursor) {
        endpoint += `&cursor=${encodeURIComponent(cursor)}`;
    }

    try {
        return await callRobloxApiJson({
            endpoint: endpoint,
            isRofluxApi: true,
        });
    } catch (error) {
        console.error(
            `RoFlux UptimeFilters: Failed to fetch ${value} servers.`,
            error,
        );
        return null;
    }
}

async function onFilterChange(value) {
    if (!value) return;

    currentCursor = null;

    if (currentDropdownInstance && LABELS[value]) {
        const trigger = currentDropdownInstance.element.querySelector(
            '.roflux-dropdown-trigger .content-emphasis',
        );
        if (trigger) trigger.textContent = LABELS[value];
    }

    document.dispatchEvent(new CustomEvent('rofluxUptimeSelected'));

    if (!document.body.classList.contains('roflux-filter-active')) {
        document.body.classList.add('roflux-filter-active');
        const clearButton = document.getElementById('roflux-clear-filter-btn');
        if (clearButton) clearButton.style.display = 'flex';
    }

    const response = await fetchUptimeServers(value, null);
    const servers = response?.servers || [];
    currentCursor = response?.next_cursor || null;

    document.dispatchEvent(
        new CustomEvent('rofluxRegionServersLoaded', {
            detail: {
                regionCode: value,
                servers: servers,
                next_cursor: currentCursor,
            },
        }),
    );
}

function createUptimeDropdown(container) {
    const dropdownItems = [
        { value: 'newest', label: ts('serverFilters.newest') },
        { value: 'oldest', label: ts('serverFilters.oldest') },
    ];

    const dropdown = createDropdown({
        items: dropdownItems,
        initialValue: null,
        onValueChange: onFilterChange,
        showFlags: false,
    });

    dropdown.element.classList.add(
        'roflux-uptime-dropdown-container',
        'roflux-filter-widget',
    );

    dropdown.element.style.minWidth = '160px';

    const trigger = dropdown.element.querySelector(
        '.roflux-dropdown-trigger .content-emphasis',
    );
    if (trigger) trigger.textContent = ts('serverFilters.uptime');

    const triggerBtn =
        dropdown.trigger ||
        dropdown.element.querySelector('.roflux-dropdown-trigger');
    if (triggerBtn) {
        addTooltip(
            triggerBtn,
            () =>
                isServerApiDisabled()
                    ? ts('regionSelector.filterDisabledByRoblox')
                    : ts('regionSelector.filterByUptime'),
            { position: 'top' },
        );
    }

    container.prepend(dropdown.element);
    currentDropdownInstance = dropdown;
    onServerApiDisabled(() => applyDisabledFilterStyle(dropdown.element));
}

export function initUptimeFilters() {
    if (isInitialized) return;
    isInitialized = true;

    document.addEventListener('rofluxRequestRegionServers', async (ev) => {
        const { regionCode } = ev.detail || {};

        if (regionCode !== 'newest' && regionCode !== 'oldest') return;

        if (!currentCursor) {
            document.dispatchEvent(
                new CustomEvent('rofluxRegionServersLoaded', {
                    detail: {
                        regionCode,
                        servers: [],
                        next_cursor: null,
                        append: true,
                    },
                }),
            );
            return;
        }

        const response = await fetchUptimeServers(regionCode, currentCursor);
        const servers = response?.servers || [];
        currentCursor = response?.next_cursor || null;

        document.dispatchEvent(
            new CustomEvent('rofluxRegionServersLoaded', {
                detail: {
                    regionCode: regionCode,
                    servers: servers,
                    next_cursor: currentCursor,
                    append: true,
                },
            }),
        );
    });

    document.addEventListener('rofluxRegionSelected', () => {
        if (currentDropdownInstance) {
            if (currentDropdownInstance.setValue)
                currentDropdownInstance.setValue(null, true);
            currentCursor = null;
            const trigger = currentDropdownInstance.element.querySelector(
                '.roflux-dropdown-trigger .content-emphasis',
            );
            if (trigger) trigger.textContent = ts('serverFilters.uptime');
        }
    });

    document.addEventListener('rofluxClearFilters', () => {
        if (currentDropdownInstance) {
            if (currentDropdownInstance.setValue)
                currentDropdownInstance.setValue(null, true);

            currentCursor = null;

            const trigger = currentDropdownInstance.element.querySelector(
                '.roflux-dropdown-trigger .content-emphasis',
            );
            if (trigger) trigger.textContent = ts('serverFilters.uptime');
        }
    });
    observeElement(
        '#roflux-main-controls',
        (container) => {
            if (container.querySelector('.roflux-uptime-dropdown-container'))
                return;
            createUptimeDropdown(container);
        },
        { multiple: false },
    );
    const container = document.getElementById('roflux-main-controls');
    if (
        container &&
        !container.querySelector('.roflux-uptime-dropdown-container')
    ) {
        createUptimeDropdown(container);
    }
}
