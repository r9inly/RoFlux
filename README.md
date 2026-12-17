<p align="center">
  <img src="./public/Assets/logo.svg" alt="RoFlux" width="520">
</p>

<p align="center">
  <strong>RoFlux</strong> is a free browser extension that adds quality-of-life features and tooling to Roblox.
</p>

## Build from source

Requires Node.js 20.19 or newer.

```bash
npm install
npm run build
```

This creates `dist` (Chrome, Edge and other Chromium browsers) and `dist-firefox` (Firefox).

## Install

Download the latest `RoFlux-chrome.zip` or `RoFlux-firefox.zip` from [Releases](https://github.com/r9inly/RoFlux/releases/latest).

**Chrome / Edge:** unzip it into a folder you'll keep, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose that folder.

**Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick `manifest.json` from the unzipped folder.

## Updating

When a new version is out, RoFlux shows a **NEW** badge on its icon and an **Update** button in its popup. Download the new zip, unzip it over your RoFlux folder (replacing the files), and click the reload button on RoFlux in `chrome://extensions`. Your settings are kept.

## Publishing a new version

```bash
npm run version:bump -- patch   # or minor, major, or an exact version like 1.2.0
git commit -am "RoFlux v1.0.1"
git push
```

GitHub Actions builds both versions and publishes the release, and every installed copy of RoFlux will see the update within a few hours.

## Contributing

Bug reports and ideas go in [Issues](https://github.com/r9inly/RoFlux/issues). See [CONTRIBUTING](.github/CONTRIBUTING.md) for how to build and open a pull request.

## License

RoFlux is licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
