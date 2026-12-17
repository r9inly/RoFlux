# RoFlux API

The backend for RoFlux, built as a Cloudflare Worker with a D1 (SQLite) database. It runs on Cloudflare's free plan.

## What it does

| Area | Endpoints |
| --- | --- |
| Sign-in | Roblox OAuth (`/v1/auth/callback`), backup sign-in by favoriting a game (`/v1/auth/fallback/*`) |
| Accounts | Settings, status, pronouns, gradients, borders, frames, badges/perks |
| Playtime | Join/leave tracking, summaries, profile heatmap (private unless the user opts in) |
| Servers | Region, version and uptime filters, server counts, datacenter map, game update history. Users' extensions report the servers they see; nothing is scraped server-side. |
| Moderation | Reports, bans, appeals, word filter, moderator panel with tiers 1–4 |
| Data | Currency rates, Rolimons item values, geolocation grid, changelog from GitHub releases |

## Configuration

Set in `wrangler.toml` under `[vars]`:

- `OWNER_USER_ID`: your Roblox user ID. You get full admin and moderator rights.
- `PERKS_FOR_EVERYONE`: `"true"` gives every signed-in user all perks. Set it to `"false"` to grant perks only through the admin API.
- `ROBLOX_CLIENT_ID`: client ID of your Roblox OAuth app (also put it in `src/content/core/apiConfig.js` in the extension).
- `FALLBACK_UNIVERSE_IDS`: comma-separated universe IDs of public games you own, used for the backup sign-in.

Secrets (set with `npx wrangler secret put NAME`, or in the Cloudflare dashboard under the Worker's Settings → Variables and Secrets):

- `ROBLOX_CLIENT_SECRET`: your Roblox OAuth app's secret.
- `ADMIN_KEY`: a long random string (24+ characters) for the admin API.

## Deploy

```bash
cd api
npm install
npx wrangler login
npx wrangler d1 create roflux        # copy the database_id it prints into wrangler.toml
npm run db:init:remote               # create the tables
npx wrangler secret put ADMIN_KEY
npx wrangler secret put ROBLOX_CLIENT_SECRET
npm run deploy
```

The API is then live at `https://roflux-api.darkwintersupport.workers.dev`. Put that address in `src/content/core/apiConfig.js` (`ROFLUX_API_ORIGIN`) and rebuild the extension.

### Roblox OAuth app

In the Roblox Creator Dashboard, go to **OAuth 2.0 Apps** and create an app:

- Redirect URL: `https://roflux-api.darkwintersupport.workers.dev/v1/auth/callback`
- Scopes: `openid` and `profile`

Copy the client ID into `wrangler.toml` and `apiConfig.js`, and store the secret as `ROBLOX_CLIENT_SECRET`. Without an OAuth app, users sign in with the backup method.

## Admin API

Send your key in the `X-Admin-Key` header.

```bash
API=https://roflux-api.darkwintersupport.workers.dev
KEY=your-admin-key

# Make someone a moderator (tier 1 = reports and appeals, 2 = bans, 3 = ban reasons, 4 = filter scan; 0 removes)
curl -X POST $API/v1/admin/moderators -H "X-Admin-Key: $KEY" -H "Content-Type: application/json" -d '{"user_id":123,"tier":2}'

# Give someone a badge (donator_1, donator_2, donator_3, legacy_donator)
curl -X POST $API/v1/admin/badges -H "X-Admin-Key: $KEY" -H "Content-Type: application/json" -d '{"user_id":123,"badge":"donator_3"}'

# Custom profile badge (sold as the 4,000 Robux "Custom Profile" pass): pick a
# name (lowercase, underscores) and an https image link; it shows on their profile
curl -X POST $API/v1/admin/badges -H "X-Admin-Key: $KEY" -H "Content-Type: application/json" -d '{"user_id":123,"badge":"custom_name","image":"https://example.com/badge.webp"}'

# Replace a config document: borders, berts, settings_locks, underrated_games, filter_words, status_page
curl -X PUT $API/v1/admin/config/filter_words -H "X-Admin-Key: $KEY" -H "Content-Type: application/json" -d '{"value":["word1","word2"]}'

# Post a status notice that shows in the extension
curl -X PUT $API/v1/admin/config/status_page -H "X-Admin-Key: $KEY" -H "Content-Type: application/json" -d '{"value":{"incidents":[{"title":"Server regions are delayed"}]}}'

# Usage numbers
curl $API/v1/admin/stats -H "X-Admin-Key: $KEY"
```

## Local testing

```bash
npm run db:init:local
npx wrangler d1 execute roflux --local --command "INSERT INTO users VALUES (6200924900,'owner','x','oauth',0,0),(111,'test','y','fallback',0,0); INSERT INTO sessions VALUES ('$(printf a%.0s {1..64} | sha256sum | cut -d' ' -f1)',6200924900,0,9999999999),('$(printf b%.0s {1..64} | sha256sum | cut -d' ' -f1)',111,0,9999999999);"
npx wrangler dev --local --var ADMIN_KEY:testadminkey-0123456789abcdef
npm test
```

## Outside services

- **ip-api.com**: finds where each Roblox datacenter is, once per datacenter (free batch endpoint).
- **Rolimons**: item values for trading features.
- **fawazahmed0/currency-api**: currency rates.
- **GitHub**: release notes for the changelog.
