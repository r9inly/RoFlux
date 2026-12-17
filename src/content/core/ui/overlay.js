// Creates roblox overlay
import { render } from 'preact';
import { createCloseButton } from './closeButton.js';
import { createAssetIcon } from './general/toast.js';
import DOMPurify from 'dompurify';
import { renderElement } from './react.js';

export function createOverlay({
    title,
    bodyContent,
    actions = [],
    maxWidth = '550px',
    maxHeight = 'calc(100dvh - 32px)',
    showLogo = false,
    preventBackdropClose = false,
    onClose,
    overflowVisible = false,
    showCloseButton = true,
}) {
    const overlay = document.createElement('div');
    overlay.className = 'roflux-global-overlay';

    const content = renderElement(<div
        className="roflux-overlay-content"
        role="dialog"
    />);

    // Never let a popup be bigger than the visible screen (the backdrop has
    // padding, so 100% keeps a gap on phones too). Browsers without dvh
    // support ignore this and fall back to the stylesheet's limits.
    content.style.maxWidth = `min(${maxWidth}, 100%)`;
    content.style.maxHeight = `min(${maxHeight}, calc(100dvh - 32px))`;
    content.style.display = 'flex';
    content.style.flexDirection = 'column';

    if (overflowVisible) {
        content.style.overflow = 'visible';
    } else {
        content.style.overflow = 'clip';
        content.style.overflowClipMargin = '30px';
    }

    const closeButtonContainer = document.createElement('div');
    closeButtonContainer.className = 'roflux-overlay-close';

    const body = document.createElement('div');
    body.className = 'roflux-overlay-body';
    body.style.flex = '1';
    if (overflowVisible) {
        body.style.overflowY = 'visible';
    } else {
        body.style.overflowY = 'auto';
    }
    body.style.minHeight = '0';

    const titleElement = document.createElement('div');
    titleElement.className = 'roflux-overlay-header';
    titleElement.style.display = 'flex';
    titleElement.style.alignItems = 'center';
    titleElement.style.flexShrink = '0';

    if (showLogo) {
        const assetName =
            typeof showLogo === 'string' ? showLogo : 'rofluxIcon';
        const altText = assetName === 'rofluxIcon' ? 'RoFlux Logo' : 'Icon';

        const logo = createAssetIcon({
            assetName,
            altText,
            width: '24px',
            height: '24px',
        });

        if (logo) {
            logo.style.marginRight = '8px';
            logo.style.flexShrink = '0';
            titleElement.prepend(logo);
        }
    }

    const titleSpan = document.createElement('span');
    titleSpan.textContent = title;
    titleSpan.style.wordBreak = 'break-word';
    titleSpan.style.minWidth = '0';
    titleElement.appendChild(titleSpan);
    content.appendChild(titleElement);

    if (typeof bodyContent === 'string') {
        const bodyContentContainer = document.createElement('div');
        bodyContentContainer.innerHTML = DOMPurify.sanitize(bodyContent);
        body.appendChild(bodyContentContainer);
    } else if (bodyContent instanceof HTMLElement) {
        body.appendChild(bodyContent);
    }

    content.appendChild(body);

    if (actions.length > 0) {
        const footer = document.createElement('div');
        footer.className = 'roflux-overlay-footer';
        footer.style.flexShrink = '0';
        actions.forEach((button) => footer.appendChild(button));
        content.appendChild(footer);
    }

    overlay.appendChild(content);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    const close = () => {
        overlay.remove();
        document.body.style.overflow = '';
        if (typeof onClose === 'function') {
            onClose();
        }
    };

    if (showCloseButton) {
        const closeButton = createCloseButton({ onClick: close });
        closeButtonContainer.appendChild(closeButton);
        content.appendChild(closeButtonContainer);
    }

    if (!preventBackdropClose) {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) close();
        });
    }

    return { overlay, close };
}
