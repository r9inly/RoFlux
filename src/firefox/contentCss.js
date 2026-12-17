(() => {
    const files = globalThis.ROFLUX_FIREFOX_CONTENT_CSS || [];
    if (!files.length) return;

    const root = document.documentElement;
    if (!root || root.querySelector(':scope > link[data-roflux-content-css]'))
        return;

    const anchor = root.firstChild;
    for (const file of files) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = chrome.runtime.getURL(file);
        link.dataset.rofluxContentCss = file;
        root.insertBefore(link, anchor);
    }
})();
