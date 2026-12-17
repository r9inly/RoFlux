// RoFlux's own top bar icons: rounded line icons drawn on a 24px grid that
// follow the top bar's text color. Used instead of Roblox's Builder Icons so
// RoFlux buttons have their own look.

const svg = (paths) =>
    `<svg class="roflux-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export const NAV_ICONS = {
    // Shield with a keyhole: privacy shortcuts
    privacy: svg(
        '<path d="M12 2.8 4.5 5.6v5.6c0 4.6 3.1 8.6 7.5 9.9 4.4-1.3 7.5-5.3 7.5-9.9V5.6Z"/><circle cx="12" cy="10.4" r="1.9"/><path d="M12 12.3v3.1"/>',
    ),
    // Classic menu bars, for people who turn on the old icon
    menu: svg(
        '<path d="M4.5 7h15"/><path d="M4.5 12h15"/><path d="M4.5 17h15"/>',
    ),
    // Person with a plus: friend requests
    friends: svg(
        '<circle cx="9.5" cy="8" r="3.4"/><path d="M3.5 19.5c.7-3.3 3.1-5.2 6-5.2s5.3 1.9 6 5.2"/><path d="M18.5 8.5v5"/><path d="M16 11h5"/>',
    ),
    // Chat bubble with two lines: messages
    messages: svg(
        '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.2 3.6c-.4.3-.8 0-.8-.4V16h0A2 2 0 0 1 4 14Z"/><path d="M8 8.6h8"/><path d="M8 11.8h5"/>',
    ),
    // Two people with a swap arrow: account switcher
    accounts: svg(
        '<circle cx="8.5" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8"/><path d="M15 9h5.5l-2-2"/><path d="M20.5 13H15l2 2"/>',
    ),
    // Flask: beta programs
    beta: svg(
        '<path d="M9.5 3.5h5"/><path d="M10.5 3.5v5.2L5.3 17.4a2 2 0 0 0 1.7 3.1h10a2 2 0 0 0 1.7-3.1l-5.2-8.7V3.5"/><path d="M7.6 14.5h8.8"/>',
    ),
};
