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

**Chrome / Edge:** open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `dist` folder.

**Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick `dist-firefox/manifest.json`.

## Contributing

Bug reports and ideas go in [Issues](https://github.com/r9inly/RoFlux/issues). See [CONTRIBUTING](.github/CONTRIBUTING.md) for how to build and open a pull request.

## License

RoFlux is licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
