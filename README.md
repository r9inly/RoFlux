<p align="center">
  <img src="./public/Assets/logo.svg" alt="RoFlux" width="520">
</p>

<p align="center">
  <strong>RoFlux</strong> is a browser extension that adds quality-of-life features and tooling to Roblox.
</p>

> **RoFlux is an unofficial fork of [RoValra](https://github.com/NotValra/RoValra) by Valra.**
> It is not made, endorsed or supported by Valra or the RoValra project. Please don't report RoFlux issues to them.

## What's different from RoValra

- Renamed to RoFlux throughout (extension name, UI text, CSS classes, storage keys).
- New RoFlux logo and icons. Valra's copyrighted artwork (logo, icons, contributor badge and donator tier images) is not included.
- Requests to the RoValra API (`apis.rovalra.com`) are switched off, because its terms don't allow other extensions to use it. Features that depend on it (moderation lookups, OAuth sign-in, profile customization, API docs) won't load data until RoFlux has a backend of its own. The switch is in `src/content/core/rofluxApiAccess.js`.
- RoValra's contributor credits, donator perks, store, account standing tab, review and donation prompts, Plus referral, and Discord and social links have been removed.

## Build from source

Requires Node.js 20.19 or newer.

```bash
npm install
npm run build
```

This creates `dist` (Chrome, Edge and other Chromium browsers) and `dist-firefox` (Firefox).

## Load into your browser

**Chrome / Edge:** open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `dist` folder.

**Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick `dist-firefox/manifest.json`.

## Credits

RoFlux is built on the work of Valra and the RoValra contributors. Their original source is at https://github.com/NotValra/RoValra.

## License

RoFlux's source code is licensed under the GNU General Public License v3.0 (GPL-3.0); see [LICENSE](LICENSE). As a fork of RoValra, it keeps that license.

The images in `public/Assets/` named in the upstream notice below (`icon-16.png`, `icon-48.png`, `icon-128.png`, `RoFluxLogo.png` (formerly `RoValraLogo.png`), `Contributor.png` and `DonatorTiers/`) have been replaced in RoFlux with new artwork. The RoFlux logo belongs to the RoFlux project. RoValra's own artwork is not included.

### Upstream RoValra licensing notice

Project Licensing Notice

Unless otherwise stated, the source code in this repository is licensed under the GNU General Public License v3.0 (GPL-3.0), reproduced below.

The following image assets are excluded from the GPL-3.0 license and are not open-source assets:

- public/Assets/Contributor.png
- public/Assets/icon-16.png
- public/Assets/icon-48.png
- public/Assets/icon-128.png
- public/Assets/RoValraLogo.png
- public/Assets/DonatorTiers/

These assets, including the RoValra logo and associated branding artwork, are copyrighted by Valra. All rights, title, and ownership in these assets remain with Valra. No license or permission to use these assets is granted except as expressly stated below.

Forks and Contributions

Forking, modifying, and redistributing the source code of this project is permitted under the terms of the GPL-3.0 license.
Contributors and fork maintainers may create, publish, distribute, and maintain forks of this project. However, the excluded assets listed above are not covered by the GPL-3.0 license. Fork maintainers must remove or replace these assets with their own original or appropriately licensed alternatives before redistributing their forks, unless they obtain prior written permission from Valra to use them.
Forks may not imply official endorsement by, affiliation with, or ownership by Valra. The RoValra name, logo, and other protected branding may not be used in a way that misrepresents a fork as the official project.
Nothing in this notice restricts the rights granted by the GPL-3.0 license to the source code covered by that license.
For permission to use the excluded assets, contact Valra directly.
