import { NAV_ICONS } from '../../core/ui/navIcons.js';
import { callRobloxApiJson } from '../../core/api.js';
import { t } from '../../core/locale/i18n.js';
import { settings } from '../../core/settings/getSettings.js';
import {
    createNavbarButton,
    removeNavbarButton,
    setNavbarButtonNotification,
} from '../../core/ui/navbarButton.js';

const SETTING_NAME = 'friendsNavbarButtonEnabled';
const NAV_ID = 'roflux-friends-navbtn';

async function addNavBtn() {
    const button = await createNavbarButton({
        id: NAV_ID,
        iconSvgData: NAV_ICONS.friends,
        tooltipText: await t('friendsNav.tooltip'),
        onClick: () => {
            window.location.href =
                'https://www.roblox.com/users/friends#!/friend-requests';
        },
    });
    if (!button) return;

    const { count } =
        (await callRobloxApiJson({
            subdomain: 'friends',
            endpoint: '/v1/user/friend-requests/count',
        }).catch(() => null)) || {};
    if (count) setNavbarButtonNotification(NAV_ID, count);
}

export async function init() {
    if (await settings[SETTING_NAME]) addNavBtn();

    document.addEventListener('roflux:settingSaved', ({ detail }) => {
        if (detail?.name !== SETTING_NAME) return;
        if (detail.value) addNavBtn();
        else removeNavbarButton(NAV_ID);
    });
}
