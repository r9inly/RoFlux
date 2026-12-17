// Bumps the RoFlux version in manifest.json, package.json and package-lock.json.
// Usage: npm run version:bump -- patch|minor|major|1.2.3
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const arg = process.argv[2] || 'patch';
const manifestPath = path.join(root, 'manifest.json');
const manifestText = fs.readFileSync(manifestPath, 'utf8');
const current = JSON.parse(manifestText).version;

function next(version, kind) {
    if (/^\d+\.\d+\.\d+$/.test(kind)) return kind;
    const [major, minor, patch] = version.split('.').map(Number);
    if (kind === 'major') return `${major + 1}.0.0`;
    if (kind === 'minor') return `${major}.${minor + 1}.0`;
    if (kind === 'patch') return `${major}.${minor}.${patch + 1}`;
    throw new Error(`Unknown bump "${kind}". Use patch, minor, major or a version like 1.2.3.`);
}

const version = next(current, arg);
const replaceVersion = (file, count = 1) => {
    const p = path.join(root, file);
    let text = fs.readFileSync(p, 'utf8');
    let done = 0;
    text = text.replace(/"version": "[^"]+"/g, (match) =>
        done++ < count ? `"version": "${version}"` : match,
    );
    fs.writeFileSync(p, text);
};
replaceVersion('manifest.json');
replaceVersion('package.json');
replaceVersion('package-lock.json', 2);

console.log(`RoFlux ${current} -> ${version}`);
console.log('Commit and push to main; GitHub will publish the release automatically.');
