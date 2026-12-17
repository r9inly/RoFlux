import { createOverlay } from '../../core/ui/overlay.js';
import { createButton } from '../../core/ui/buttons.js';
import DOMPurify from 'dompurify';
import { ts } from '../../core/locale/i18n.js';

// Settings tabs shown in the welcome tour, in sidebar order.
const TOUR_TABS = [
    'marketplace',
    'experiences',
    'profile',
    'home',
    'communities',
    'avatar',
    'transactions',
    'trading',
    'plus',
    'navigation',
    'privacy',
    'customization',
    'webClient',
    'developer',
    'misc',
];

function buildTour() {
    const list = document.createElement('ul');
    list.className = 'roflux-onboarding-tour';

    for (const key of TOUR_TABS) {
        const item = document.createElement('li');
        item.className = 'roflux-onboarding-tour-item';

        const name = document.createElement('span');
        name.className = 'roflux-onboarding-tour-name';
        name.textContent = ts(`onboarding.tour.${key}.name`);

        const text = document.createElement('span');
        text.className = 'roflux-onboarding-tour-text';
        text.textContent = ts(`onboarding.tour.${key}.text`);

        item.append(name, text);
        list.appendChild(item);
    }

    return list;
}

export function init() {
    chrome.storage.local.get({ onboardingShown: false }, function (settings) {
        if (settings.onboardingShown) return;

        const bodyContent = document.createElement('div');
        bodyContent.className = 'roflux-onboarding';

        const intro = document.createElement('p');
        intro.className = 'roflux-onboarding-intro';
        intro.innerHTML = DOMPurify.sanitize(ts('onboarding.thankYou'));

        const howTo = document.createElement('p');
        howTo.className = 'roflux-onboarding-howto';
        howTo.innerHTML = DOMPurify.sanitize(
            ts('onboarding.settingsInstruction'),
        );

        const tourTitle = document.createElement('h3');
        tourTitle.className = 'roflux-onboarding-section-title';
        tourTitle.textContent = ts('onboarding.tourTitle');

        const footer = document.createElement('p');
        footer.className = 'roflux-onboarding-footnote';
        footer.append(`${ts('onboarding.description')} ${ts('onboarding.agreement')} `);
        const githubLink = document.createElement('a');
        githubLink.href = 'https://github.com/r9inly/RoFlux';
        githubLink.target = '_blank';
        githubLink.rel = 'noopener noreferrer';
        githubLink.textContent = ts('onboarding.github');
        footer.append(githubLink);

        bodyContent.append(intro, howTo, tourTitle, buildTour(), footer);

        const acknowledgeOnboarding = () => {
            chrome.storage.local.set({ onboardingShown: true }, function () {
                console.log(
                    'RoFlux: Onboarding acknowledged and marked as shown.',
                );
            });
        };

        const gotItButton = createButton(ts('onboarding.gotIt'), 'primary');

        const { close } = createOverlay({
            title: ts('onboarding.title'),
            bodyContent: bodyContent,
            actions: [gotItButton],
            maxWidth: '620px',
            showLogo: true,
            preventBackdropClose: true,
            onClose: acknowledgeOnboarding,
        });

        gotItButton.addEventListener('click', () => {
            close();
        });
    });
}
