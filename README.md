# Munin

A personal world-news monitor: a draggable night globe with crisis hotspots, a morning-brief dashboard and a news reader, fed by an hourly collector.

- **Collector** (`scripts/collect.mjs`): reads the RSS feeds in `feeds.json`, tags each headline with countries, region and topic (`scripts/geo.mjs`), and pulls earthquakes (USGS), disasters (GDACS) and market closes (Stooq).
- **Schedule** (`.github/workflows/collect.yml`): GitHub Actions runs the collector every hour, saves the results in `site/data/`, and publishes the page with GitHub Pages.
- **Politics** (`scripts/politics.mjs`): once a day it asks Wikidata who holds power in every country (head of state, head of government, party, since when), each country's legislature, and upcoming national elections, and logs any change in power it detects.
- **Page** (`site/index.html`): one static page that reads the JSON files. No server, no database, no API keys.

Everything runs on GitHub's free tier for a public repository.

## Setup (about 10 minutes)

1. **Create a GitHub account** at github.com if you don't have one.
2. **Create a repository**: click **+** (top right) → **New repository** → name it `munin` → **Public** → **Create repository**.
3. **Upload the files**: on the new repository's page click **uploading an existing file**, then drag in *everything* from this folder (unzipped), including the `.github` folder.
   - The `.github` folder is hidden by default. On a Mac press **Cmd + Shift + .** in Finder to show it; on Windows tick **View → Hidden items** in Explorer.
   - If it still doesn't upload, create it by hand: **Add file → Create new file**, type the name `.github/workflows/collect.yml`, paste the contents of that file, and click **Commit changes**.
   - Don't upload `node_modules` if you have one.
4. **Turn on Pages**: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
5. **Run it once**: **Actions** tab → **Collect news and publish** → **Run workflow**. After a minute or two the run turns green.
6. **Open your site** at `https://<your-username>.github.io/munin/`. From now on it updates every hour by itself.

## Checking that feeds work

Open the **News reader** and expand **Feed status** at the bottom: each feed shows a green dot and its item count, or a red dot and the error. The log of each run (Actions tab → a run → *Collect feeds*) lists failed feeds too. Feed addresses change from time to time; if one stays red, look for "RSS" on the outlet's site and update `feeds.json`.

## Making it yours

| What | Where |
|---|---|
| Add or remove outlets | `feeds.json` (`kind: "intl"` counts for Rising topics, `"national"` doesn't) |
| Country names, leaders and topic keywords | `scripts/geo.mjs` (update leaders when governments change) |
| Central bank rates | `site/data/rates.json` (edit by hand when a bank moves) |
| Upcoming events | `site/data/calendar.json` |
| Crises on the globe (names, coordinates, "since" dates, sides) | the `CRISES` list in `site/index.html` |
| Market indices | the `MARKETS` list in `scripts/collect.mjs` |
| Country names Wikidata uses differently | the `ALIAS` list in `scripts/politics.mjs` |
| How often it runs | the `cron` line in `.github/workflows/collect.yml` |

You can edit any of these directly on github.com (open the file → pencil icon → **Commit changes**); the site republishes automatically.

## Run it on your own computer (optional)

```bash
npm install
npm run collect     # fetches everything into site/data/
npm test            # checks the feed parser and keyword rules
npx serve site      # or any static server, then open the address it prints
```

## Good to know

- **Politics data comes from Wikidata**, which volunteers edit. Big changes (a new prime minister) usually appear within hours or days, smaller details (seat counts, election dates) can lag or be missing. Each profile links to its Wikidata page, where you can correct it yourself.
- **Changes in power** start being detected from the second day, once there is a previous day to compare with.

- **Repository size**: each run saves the latest data, so the repository grows slowly (a few MB a month). Day files older than 30 days are deleted automatically.
- **Scheduled runs pause after long inactivity**: GitHub can disable schedules in repositories with no activity for about 60 days. The hourly data commits normally count as activity; if the schedule ever stops, re-enable it in the Actions tab.
- **Copyright**: the page shows headlines, short feed descriptions and links to the original articles, which is what RSS feeds are published for. Keep it that way rather than copying full articles.
- **Rising topics** compares how many *different* international outlets mention a country in the last 36 hours with its usual level. It needs about four days of history before it switches from counts to "×2.3 vs usual".
