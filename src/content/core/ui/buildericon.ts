import DOMPurify, { safeHtml } from "../packages/dompurify";

type CSSLength = `${number}${'%'|'cap'|'ch'|'cm'|'deg'|'dpcm'|'dpi'|'dppx'|'dvb'|'dvh'|'dvi'|'dvmax'|'dvmin'|'dvw'|'em'|'ex'|'grad'|'Hz'|'ic'|'in'|'kHz'|'lh'|'lvb'|'lvh'|'lvi'|'lvmax'|'lvmin'|'lvw'|'mm'|'ms'|'pc'|'pt'|'px'|'Q'|'rad'|'rcap'|'rch'|'rem'|'rex'|'ric'|'rlh'|'s'|'svb'|'svh'|'svi'|'svmax'|'svmin'|'svw'|'turn'|'vb'|'vh'|'vi'|'vmax'|'vmin'|'vw'|'x'|'fr'|'cqb'|'cqh'|'cqi'|'cqmax'|'cqmin'|'cqw'}`;

type PresetSizes =
    'x-small'
    | 'small'
    | 'medium'
    | 'large'
    | 'x-large'
    | 'xx-large';

type PresetSizeAlias =
    'xsmall'
    | 'xs'
    | 's'
    | 'med'
    | 'm'
    | 'l'
    | 'xl'
    | 'xlarge'
    | 'xxl'
    | 'xxlarge'

type Sizes = PresetSizes | CSSLength;

export interface Icon {
    icon: string,
    filled: boolean,
    size: Sizes,
    material: boolean,
    roflux: boolean
}

export type IconInfo =  {
    isIcon: boolean,
} & Icon;

export type IconOptions = {
    filled?: boolean,
    size?: Sizes,
    classes?: string | string[],
    material?: boolean,
    roflux?: boolean,
} & Icon;

function convertAlias(alias: Sizes | PresetSizeAlias): Sizes {
    switch (alias) {
        case 'xsmall':
        case 'xs':
            return 'x-small';
        case 's':
            return 'small';
        case 'med':
        case 'm':
            return 'medium';
        case 'l':
            return 'large';
        case 'xl':
        case 'xlarge':
            return 'x-large';
        case 'xxl':
        case 'xxlarge':
            return 'xx-large';
        default:
         return alias
    }
}

export function Icon({
    icon,
    filled,
    size,
    classes,
    material,
    roflux,
}: IconOptions): HTMLElement {
    const iconElement = document.createElement('icon');

    if (filled)
        iconElement.toggleAttribute('filled');
    if (material)
        iconElement.toggleAttribute('material');
    if (roflux)
        iconElement.toggleAttribute('roflux');

    if (typeof classes == 'string')
        iconElement.className = classes;
    else if (typeof classes == 'object' && Array.isArray(classes))
        iconElement.classList.add(...classes);

    iconElement.setAttribute('size', size ?? '1em');

    iconElement.textContent = icon;

    return iconElement;
}

export function IconText({
    icon,
    filled,
    size,
    classes,
    material,
    roflux
}: IconOptions): string {
    let iconElement = Icon({ icon, filled, size, classes, material, roflux });

    return iconElement.outerHTML;
}

export function GetIconInfo(icon: HTMLElement, shouldAlwaysReturnCSSLength = false): Readonly<IconInfo> {
    return {
        icon: icon.textContent,
        filled: icon.hasAttribute('filled') || icon.hasAttribute('fill'),
        material: icon.hasAttribute('material'),
        roflux: icon.hasAttribute('roflux'),
        size: shouldAlwaysReturnCSSLength ? `${icon.scrollHeight}px` : convertAlias((icon.getAttribute('size') || '1em') as PresetSizeAlias | Sizes),
        isIcon: icon.nodeName.toLowerCase() == 'icon',
    }
}

export function ChangeIcon(iconEl: HTMLElement, { icon, filled, size, material, roflux }: Partial<Icon> ): HTMLElement | null {
    if (!iconEl || iconEl.nodeName.toLowerCase() != 'icon') return null;

    if (icon) iconEl.textContent = DOMPurify.sanitize(icon);
    if (filled && !iconEl.hasAttribute('filled')) {
        iconEl.toggleAttribute('filled');
        if (iconEl.hasAttribute('fill'))
            iconEl.toggleAttribute('fill');
    } else if (filled == false) {
        if (iconEl.hasAttribute('fill'))
            iconEl.toggleAttribute('fill');
        if (iconEl.hasAttribute('filled'))
            iconEl.toggleAttribute('filled');
    }
    if (material && !iconEl.hasAttribute('material')) {
        iconEl.toggleAttribute('material');
    } else if (material == false && iconEl.hasAttribute('material')) {
        iconEl.toggleAttribute('material');
    }
    if (roflux && !iconEl.hasAttribute('roflux')) {
        iconEl.toggleAttribute('roflux');
    } else if (roflux == false && iconEl.hasAttribute('roflux')) {
        iconEl.toggleAttribute('roflux');
    }

    if (size) iconEl.setAttribute('size', size);

    return iconEl;
}
