const THEME_VARIABLES = {
    content: 'var(--roflux-theme-content)',
    text: 'var(--roflux-theme-text)',
    header: 'var(--roflux-theme-header)',
    sliderOn: 'var(--roflux-theme-sliderOn)',
    sliderOff: 'var(--roflux-theme-sliderOff)',
    sliderButton: 'var(--roflux-theme-sliderButton)',
    buttonText: 'var(--roflux-theme-buttonText)',
    buttonBg: 'var(--roflux-theme-buttonBg)',
    buttonHover: 'var(--roflux-theme-buttonHover)',
    buttonActive: 'var(--roflux-theme-buttonActive)',
    buttonBorder: 'var(--roflux-theme-buttonBorder)',
    discordLink: 'var(--roflux-theme-discordLink)',
    githubLink: 'var(--roflux-theme-githubLink)',
    robloxLink: 'var(--roflux-theme-robloxLink)',
};

export const THEME_CONFIG = {
    light: THEME_VARIABLES,
    dark: THEME_VARIABLES,
};

export function getCurrentTheme() {
    if (document.body?.classList.contains('dark-theme')) return 'dark';
    if (document.documentElement.classList.contains('color-mode-dark'))
        return 'dark';
    return 'light';
}

export function isDarkMode() {
    return getCurrentTheme() === 'dark';
}

export function withErrorHandling(fn, context = '') {
    return async (...args) => {
        try {
            return await fn(...args);
        } catch (error) {
            console.error(`Error in ${context}:`, error);
            return null;
        }
    };
}
