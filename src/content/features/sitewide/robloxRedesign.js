// Roblox redesign options: game card size and corner style.
// (Look presets are applied by themeVariables.js.)
import { settings } from '../../core/settings/getSettings.js';

const OPTIONS = {
    robloxGameCardSize: {
        attribute: 'rofluxCardSize',
        values: ['small', 'large'],
    },
    robloxCornerStyle: {
        attribute: 'rofluxCorners',
        values: ['soft', 'round'],
    },
};

function apply(key, value) {
    const option = OPTIONS[key];
    const root = document.documentElement;
    if (option.values.includes(value)) root.dataset[option.attribute] = value;
    else delete root.dataset[option.attribute];
}

export async function init() {
    for (const key of Object.keys(OPTIONS)) {
        apply(key, await settings[key]);
    }
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        for (const key of Object.keys(OPTIONS)) {
            if (changes[key]) apply(key, changes[key].newValue);
        }
    });
}
