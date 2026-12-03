<div align="center">

# Steam Store Enhancer

[![简体中文](https://img.shields.io/badge/README-简体中文-67c1f5?style=for-the-badge)](./README.md)
[![English](https://img.shields.io/badge/README-English-67c1f5?style=for-the-badge)](./README.en.md)
[![日本語](https://img.shields.io/badge/README-日本語-67c1f5?style=for-the-badge)](./README.ja.md)

**Regional prices · Currency conversion · Quick add · Cart tools · Family library markers**

Clearer price information across the Steam store, wishlist and cart.

![Version](https://img.shields.io/badge/version-1.17.3-67c1f5?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Tampermonkey-1b2838?style=flat-square)
![License](https://img.shields.io/badge/license-AGPL--3.0-green?style=flat-square)

[Features](#features) · [Installation](#installation) · [Settings](#settings) · [License and credits](#license-and-credits)

</div>

---

## Features

### 🌍 Regional prices

Show another region’s actual Steam price beside the original price without changing your store region.

- Supports games, packages and bundles in supported store lists and wishlists, including items that are not discounted.
- Shows original and discounted prices separately.
- Includes China, the US, Japan, Ukraine, South Asia USD and many other price regions; region codes such as `CN` and `US` are optional.
- Choose a display currency for regional quotes and the cart’s regional subtotal. Converted amounts use automatic exchange rates and an `≈` marker. If no rate is available, the original regional currency is retained.
- Region locks appear in red. Free items, missing quotes and temporarily unconfirmed prices have separate states. Only Steam’s explicit country restriction flag is treated as a region lock.

### 🛒 Regional cart total

Displays an estimated total for the selected region next to Steam’s cart total. Items without confirmed quotes are excluded and counted separately, including region locks, missing quotes and request failures. Free items count as zero.

For signed-in accounts, eligible bundles can show an estimated completion price. The estimate uses package prices and the bundle discount in the target region, excluding permanently owned packages or packages whose games are all owned. Partially owned packages remain fully priced; subscription access does not count as permanent ownership. If nothing can be deducted, the returned full bundle price is used without a completion label. Bundles that must be purchased as a set retain their full price. Gift bundles are labeled as full bundles and do not use the buyer’s library to estimate the recipient’s discount. Incomplete data is excluded from the subtotal.

> Quotes and estimates are for reference. A regional quote does not establish purchase eligibility. Availability and the final amount are determined by Steam checkout.

### 💱 Currency conversion

Adds a converted amount beside the original price on supported store, Community Market and checkout pages.

- The cart has its own scanner, including items priced in a currency different from the account region. If the account region cannot be read, currency symbols are used to identify source currencies.
- Fetches and caches exchange rates automatically; a custom rate is also supported.
- When a refresh fails but an older cached rate exists, the result includes a stale-rate label and timestamp. Without a usable rate, the original price is retained.
- Failed currency pairs can be queried again after a one-minute cooldown. Requests on the same page are merged; short shared leases and caches reduce duplicate requests between tabs. Strict coordination across different domains is not guaranteed.
- Choose the target region, currency symbol and symbol position. Conversion can be disabled on the Market home page.
- Original prices remain visible for comparison.

### ⚡ Quick add and cart management

Adds cart buttons to supported search results, home and recommendation lists, wishlists and purchase areas. Choose an edition when multiple purchase options exist.

- **Import:** accepts Steam store links, SteamDB links, AppIDs, SubIDs and BundleIDs, removes duplicates and reads purchase options.
- **Export:** exports the signed-in account’s cart as reusable text, replacing or appending to existing text.
- **Discount filters:** separate discounted-only switches for import and export.
- **Extract lists:** saves recognizable items currently loaded on a page for later import from the cart.
- **Gift / personal use:** changes cart items in bulk; optionally enter the recipient’s SteamID or friend code.
- **Saved lists:** input is saved automatically and can be copied, cleared or reloaded.
- **Cart actions:** links to cart history, reloads the cart and empties it after confirmation.
- Uses the global Chinese, English or Japanese interface setting. An optional header indicator shows the account region.

### ⏳ Sale countdowns

Shows sale end times and remaining time for visible discounted games in wishlists and supported home, search and recommendation lists. End times come from game details. Non-discounted items do not receive countdowns. This feature can be disabled in settings.

### Game details on hover

Hover over games in supported store lists or wishlists to open a details card, normally to the left of the item. When space is limited, the card moves above or below it within the viewport. It includes the publisher, developer, franchise, positive review percentage and review count, Early Access status, interface/audio/subtitle languages, up to five tags and a short description. Move the pointer onto the card to scroll. Game name links in Steam friends’ activity feeds are supported too. The feature can be disabled.

### 💬 Bulk profile comments

Select friends in the Steam friends list to send the same comment to their profiles one at a time. The tool confirms the recipient count before sending and waits four seconds between recipients.

The tool appears below Steam’s native management area, with Comments, Comment settings and Statistics tabs. Selection checkboxes appear on friend cards and are shared by comments and local groups. Progress is shown in the Comments tab.

Use **Stop further sends** to stop the sequence. Stopping during the delay takes effect immediately; an in-flight request may remain unconfirmed. Previously posted comments are not undone. HTTP 403/429 stops subsequent sends with a permission or rate-limit explanation. Timeouts, lost responses and invalid results are marked unconfirmed and never retried automatically. Results distinguish sent, failed, unconfirmed and not sent; check the affected profiles before retrying.

### 👥 Local friend groups

Create custom groups, add or remove selected loaded friends, and view group sizes. Groups are stored locally per Steam account and do not change Steam nicknames or friendships.

The statistics show loaded friends, recognizable online friends and custom group counts. They update with Steam’s list and cover only friends currently loaded on the page, not the account’s complete friend list.

### 👨‍👩‍👧‍👦 Family library markers

Scan your Steam family and cache shareable games locally.

- **List markers:** identifies games in the family library in supported home, search, category and wishlist lists, including dynamic content and the newer wishlist.
- **Game pages:** ownership notice, contributors and a Play now link.
- **Contributions:** member totals segmented by how many members own the same game. Hover or focus a segment for counts, totals and percentages. The chart includes your account and does not represent simultaneous playable copies.
- **Navigation shortcut:** My family library appears beside the wishlist button with the cached game count.
- **Recent purchases:** sorted by the earliest acquisition time recorded by the API. Games acquired within 30 days with only one owner are highlighted in green. Search by game or contributor.
- **Cache management:** manual scans, optional scans every 24 hours and confirmed cache clearing. Caches are isolated by account.

List markers mainly highlight games that family members own and the current account does not. Contributors can still be viewed on game pages when you also own the game.

### ⚙️ Unified settings and languages

A Steam-style dark dialog controls each feature independently. Regional quotes and currency conversion have separate target regions.

The interface supports Simplified Chinese, English and Japanese. **Auto (browser language)** is the default: browser language preferences are checked in order, with `zh` variants mapped to Simplified Chinese, `en` to English and `ja` to Japanese. If none match, English is used. Choose **Interface language** at the top of settings to override detection or return to automatic mode, then save and reload.

The setting covers script menus, settings, cart tools, family library, friend tools, regional status labels, countdowns and hover-card labels. It replaces the old cart-only language setting. It does not change Steam’s own language or the account/purchase region. Game names, descriptions and user content returned by Steam retain their source language; diagnostic logs retain their original wording.

### 🚦 Profile feature restrictions

Small colored labels beside recognizable game titles indicate Unrestricted (green), Steam is learning (yellow), Limited (red) or Invalid (gray). These concern profile features, separately from country purchase restrictions.

The script first checks [F1NN1ER’s restricted games database](https://github.com/F1NN1ER/getSteamRestrictedGameLIst), then a separate Steam check cache, then the store page. Missing or invalid entries are checked against Steam. Network errors, age gates and incomplete pages are not treated as unrestricted.

The database has GitHub Raw, jsDelivr and jsDelivr Fastly sources. A small parallel speed probe orders downloads with fallback between sources; where available, one commit revision is used across mirrors. Successful downloads replace the previous snapshot. The database expires after 24 hours; stale valid data remains visible while refreshing. Failed refreshes retry after 15 minutes, including on pages left open.

Confirmed Steam checks are cached for seven days by default, configurable from 1 to 365 days. Expired records or records without timestamps are checked again when needed. Requests are serialized with at least four seconds between starts. HTTP 403/429 or three consecutive unconfirmed checks trigger a persistent 15–60 minute cooldown. Same-origin tabs coordinate where Web Locks is supported; strict coordination across domains is not guaranteed. Rate limiting reduces load but cannot guarantee that Steam will not restrict access.

The userscript menu’s **Clear cache** removes restriction data, Steam check and throttle records, all family caches and exchange-rate caches, then reloads the page. Settings, friend groups and cart lists are preserved. Other open pages need reloading to release their own memory caches.

Supported locations include game pages and recognizable titles in search, home, recommendations, wishlists and Community pages, including dynamic lists. Image-only cards without visible titles are not labeled. Unconfirmed Steam checks retry after 15 minutes while the page remains open. Disable this feature using Show profile feature restrictions.

## Display example

An item displayed at **$10.00**, converted to **￥80**, with an actual China-region price of **¥32.00**, could appear as:

```text
$10.00(￥80) (CN ¥32.00)
```

The parenthesized `￥80` is an exchange-rate calculation; `CN ¥32.00` is Steam’s actual regional price. They serve different purposes and may differ substantially.

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) in your browser.
2. Open [Steam Store Enhancer on Greasy Fork](https://greasyfork.org/en/scripts/605911-steam-store-enhancer), click Install, and confirm in Tampermonkey.
3. Open or reload a supported Steam page.
4. Open Tampermonkey’s menu and choose **Settings** (translated according to your browser language).
5. Adjust options and choose **Save and reload**.

Alternatively, download [Steam Store Enhancer.user.js](./Steam%20Store%20Enhancer.user.js) and import it using Tampermonkey’s Utilities → Import from file.

Disable overlapping regional-price, conversion, cart or family-library scripts to avoid duplicate UI.

## Settings

| Option | Purpose | Default |
| :--- | :--- | :--- |
| Interface language | Auto, 简体中文, English or 日本語; applies after saving and reloading | Auto; English fallback |
| Additional price region | Region whose actual Steam prices are appended | Chinese yuan |
| Currency for regional prices | Display currency for regional quotes and totals | Region’s original currency |
| Show regional prices | Regional quotes and cart subtotal | On |
| Enable currency conversion | Exchange-rate conversion beside original prices | On |
| Enable quick add and cart tools | Cart buttons, list extraction and cart panel | On |
| Mark games in the family library | Family ownership markers | On |
| Show profile feature restrictions | Unrestricted, learning, limited and invalid labels | On |
| Show sale countdowns | Countdown labels on wishlists and supported store lists | On |
| Show game details on hover | Game details cards | On |
| Scan automatically every 24 hours | Refresh missing or expired family cache on store pages | On |
| Family library management | Scans, contributions, recent purchases and cache clearing | — |
| Show account region | Region indicator beside the header wallet area | Off |
| Target region for conversion | Determines the conversion currency | China |
| Show region codes | Prefixes regional quotes with region codes | On |
| Converted currency symbol | Custom conversion symbol | `￥` |
| Currency symbol position | Before or after the amount | Before |
| Exchange rate cache lifetime | Automatic-rate cache duration in hours | 1 hour |
| Steam restriction check cache lifetime | Confirmed Steam results, 1–365 days | 7 days |
| Use a custom exchange rate | Use the entered rate | Off |
| Custom rate | Source currency units per 1 target currency unit | `1` |
| Disable conversion on Market home | Pause conversion on the Community Market home page | Off |
| Log level | `debug`, `info`, `warn`, `error`, `off` | `info` |
| Copy diagnostic logs | Copies up to 200 recent level-filtered in-memory records | — |

### Custom exchange rate example

To convert dollars to yuan at **USD 1 = CNY 8**, select China, enable the custom rate and enter **`0.125`**: one yuan buys 0.125 dollars. The formula is `original amount ÷ custom rate`, so `$10 ÷ 0.125 = ￥80`. The custom rate applies to every matched source currency; use automatic rates when browsing multiple currencies. Adjust the currency symbol when changing the target currency.

## Bulk cart import

Open the Steam **cart page** and enter one item per line:

```text
730                             # Bare numbers are AppIDs
app/570                         # Game
sub/123                         # Package; replace this example ID
bundle/456                      # Bundle; replace this example ID
https://store.steampowered.com/app/730/
https://steamdb.info/app/570/
```

The aliases `a/`, `s/` and `b/` also work. Text after `#` is ignored as a comment. Import reads purchase options, records results and submits eligible items after confirmation.

AppIDs use the first purchasable edition returned by the API. The text area lists the selected editions, IDs, prices and selection rule before confirmation. Submission uses batches of up to 50. Use a specific `sub/` or `bundle/` to select another edition, or use a quick-add button and choose an edition interactively.

Read, selected, submitting, confirmed, failed, unconfirmed and not submitted are distinct states. Reading an item does not confirm it was added. Confirmation requires matching cart items and returned line item IDs. A failed or incomplete batch stops later batches while preserving previous results and unsent items. Timed-out, lost or invalid write responses are unconfirmed and are never automatically retried. Check the native cart before retrying, and use Refresh cart to see Steam’s latest state.

Cart actions require a Steam store login and always use the **current account region**. Regional-price and conversion settings do not change the purchase region. Free, unreleased or region-restricted items may lack purchase options.

When setting items as gifts, leave the recipient blank to defer selection; Cancel stops the action. Gift/personal-use changes preserve existing private purchase flags and reread the cart to verify them. If Steam rejects the combination, later changes stop; the tool does not clear privacy flags and retry. Verify unconfirmed results in Steam’s cart.

## Family library setup

On a signed-in Steam store account that belongs to a family, open Settings → **Family library: scan, contributions and recent purchases** → **Scan family library now**. Successful scans update statistics, game lists and page markers.

Automatic scans check missing or 24-hour-old caches on visible store pages and when the page becomes visible again. Duplicate triggers on a page share one scan. Failures preserve the old cache and wait an hour before another automatic attempt; manual scans remain available. Disabling automatic scans cancels background scheduling, and disposing the page feature cancels its timers.

Store and Community entry points verify the signed-in SteamID before displaying caches. Other accounts’ data is hidden when identity cannot be verified. Legacy caches migrate only after an account match; up to eight recently updated account caches are retained. The management dialog clears the current account’s cache; the menu clears all account caches. Account changes during a scan discard its results.

Steam determines sharing eligibility and simultaneous playable copies. The API’s earliest recorded acquisition time cannot establish each member’s individual purchase date. Storage is separate from older family-library scripts, so scan again on first use. Access tokens are not stored in family caches.

## Supported pages

| Page | Regional prices | Conversion | Cart tools |
| :--- | :---: | :---: | :--- |
| Steam store | ✓ | ✓ | Supported lists/purchase areas and extraction |
| Wishlist | ✓ | ✓ | Quick add and extraction |
| Cart | ✓, including subtotal | ✓ | Import/export, gift/personal use and lists |
| Steam Community / Market | — | ✓ | Quick add where recognizable item lists exist |
| Steam checkout | — | ✓ | — |

Regional prices come from Steam APIs; automatic exchange rates come from Augmented Steam. Coverage depends on Steam’s page structure and price elements and may need updates when Steam changes its pages. Family markers cover supported store lists, game pages and wishlists.

## Development

Requires [Node.js](https://nodejs.org/) 20 or newer; Node.js 22 matches validation CI. Edit modules under `src/`, then run these commands in order:

```sh
npm ci
npm run build
npm run check
npm test
```

Build concatenates the modules into the installable `Steam Store Enhancer.user.js`. Commit the generated script with source changes; do not edit it directly. Check validates generated-file consistency and JavaScript syntax; tests use Node’s built-in test runner.

See [maintenance notes](docs/architecture.md) (Chinese) for module responsibilities. `scripts/build.mjs` defines dependency order. `src/main.js` coordinates routes, accounts and feature switches; setting changes restart affected features. Conversion uses a bounded worker pool, while requests retain their queues and Steam throttling.

Translations are centralized in `src/i18n/messages.js`; each row contains the Chinese source, English and Japanese. Use `t('Chinese source', { name: value })` with matching named placeholders instead of joining sentence fragments. Detection, fallback and localized region names live in `src/i18n/index.js`. The `sse_language` preference survives cache clearing and applies on reload. Diagnostics live in `src/logging/`, conversion in `src/conversion/`, and the shared request queue in `src/network.js`.

## Showcase site

The [showcase](https://linyaocrush.github.io/Steam-Store-Enhancer/) has a home page plus pages for prices and sales, store and cart, friend tools, family library, and installation/settings. Each has a Three.js scene and readable content without WebGL. Sources are in [`site/`](./site/), with the version read from `src/metadata.txt` during the build.

The site is a separate npm project:

```sh
npm --prefix site ci
npm --prefix site run dev
# Production verification
npm --prefix site run build
```

For initial deployment, set repository Settings → Pages → Build and deployment → Source to GitHub Actions. Matching site/version changes on `main` trigger the [deployment workflow](./.github/workflows/pages.yml); manual runs are supported. Output is `site/dist/` and is not committed.

The website supports Simplified Chinese, English and Japanese. It follows browser language preferences by default, falling back to English. The header selector switches instantly or returns to automatic mode. Its `sse_site_language` preference persists across pages and synchronizes across tabs, independently of the userscript. Page content, titles, descriptions, accessibility labels and interactive demos follow the selection; license links open the matching README.

## License and credits

Licensed under **[AGPL-3.0](./LICENSE)**, retaining the original authors’ attribution. The original currency conversion project uses MIT.

- Cart features integrate and adapt **Chr_**’s [Fast_Add_Cart](https://greasyfork.org/scripts/432190) (AGPL-3.0).
- Bulk friend comments reference **Miku39**’s Steam assistant (Steam小助手) 1.2.3.4.5 (GPL). The sending flow was rewritten for this project; friend-page background images were not included.
- Family features adapt **Cliencer Goge**’s [Steam family library ownership marker](https://greasyfork.org/scripts/491817) (GPLv3), including scanning, sharing notices and contribution statistics.
- Currency conversion comes from **marioplus**’s [steam-price-converter](https://github.com/marioplus/steam-price-converter).

Thank you to the original authors for sharing their work.
