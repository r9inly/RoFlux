# RoFlux: store listing kit

Everything needed to list RoFlux on an extension store. Paste each part into
the matching box. The images are in this folder.

## Packages
Download them from the latest release: https://github.com/r9inly/RoFlux/releases/latest
- Chrome Web Store, Edge Add-ons, Opera Add-ons: `RoFlux-chrome.zip`
- Firefox Add-ons: `RoFlux-firefox.zip`

Firefox only: the code is bundled, so Mozilla asks for the source. Upload the
repo's "Source code (zip)" from the same release, with this build note:
`Node 20+: npm ci && npm run build. The Firefox add-on is written to dist-firefox/.`

Store fees: Chrome Web Store has a one-time developer fee (prepaid cards are not
accepted). Edge, Firefox and Opera are free.

## Store listing tab

**Description** (the name and short summary come from the zip automatically)

```
RoFlux adds the features other Roblox extensions charge for, for free.

COSMETICS
• Animated avatar borders and profile frames that other RoFlux users can see
• Winter and neon collections, each in a still and an animated version
• Custom profile badges

PROFILE & SOCIAL
• Playtime stats on profiles
• Friend tools, quick account switching and privacy controls
• Profile header badges and cleaner profile layouts

GAMES & SERVERS
• Server list with regions, uptime, version and more
• Region filters and quick join tools

ROBUX & TRANSACTIONS
• Spending and revenue breakdowns with charts, monthly trends and top creators
• Pending Robux tracking

LOOK & FEEL
• Full theme editor and a cleaner settings panel
• Hundreds of settings, each with a plain explanation

RoFlux only runs on roblox.com. It never sees your Roblox password, and it has no ads or trackers.

RoFlux is not affiliated with or endorsed by Roblox Corporation.
```

**Category:** Social & Communication (or Fun)
**Language:** English

**Graphic assets**
- Store icon: `store-icon-128.png`
- Screenshots: `screenshot-1.png` to `screenshot-4.png` (1280×800)
- Small promo tile: `promo-tile-440x280.png`

**Additional fields**
- Homepage URL: https://github.com/r9inly/RoFlux
- Support URL: https://github.com/r9inly/RoFlux/issues

## Privacy tab

**Single purpose**
```
RoFlux improves the Roblox website (roblox.com) by adding features, cosmetics and settings to its pages.
```

**Permission justifications**

storage:
```
Saves the user's RoFlux settings, theme and cached data in the browser.
```
scripting:
```
Injects RoFlux's own bundled scripts into roblox.com pages for features that must run in the page context. No remote code is executed.
```
declarativeNetRequest:
```
Adjusts specific roblox.com requests for optional features (for example server joining tools and status rules). Only roblox.com URLs are affected.
```
alarms:
```
Schedules a periodic check for RoFlux updates.
```
Host permission (*.roblox.com):
```
RoFlux only works on roblox.com, where it adds its features and calls Roblox's own APIs with the user's existing session.
```
Optional permissions (asked for only when the user turns on a feature):
- webNavigation: `Detects navigation on roblox.com for optional redirect and join features.`
- contextMenus: `Adds optional right-click shortcuts on roblox.com.`
- webRequest: `Reads roblox.com request details for optional item and avatar features.`
- notifications: `Shows optional desktop notifications the user turns on.`
- cookies: `Used by the optional account switcher to switch between the user's own Roblox accounts.`

**Remote code:** No, I am not using remote code.

**Data usage:** tick these:
- Personally identifiable information (Roblox user ID and username, only when signing in to RoFlux)
- User activity (optional playtime tracking)

Then tick all three certifications (not sold, not used for unrelated purposes, not used for credit).

**Privacy policy URL**
```
https://github.com/r9inly/RoFlux/blob/main/PRIVACY.md
```

## Distribution tab
- Visibility: Public
- Regions: All regions
