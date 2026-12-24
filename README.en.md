<p align="center">
  <img src="public/assets/logo.svg" width="76" height="76" alt="OpenCamera">
</p>
<h1 align="center">OpenCamera</h1>
<p align="center">Pick a body, pair a lens, and track price changes on Taobao and JD.com.</p>

[中文](README.md) · **English** · [日本語](README.ja.md) · [한국어](README.ko.md)

![OpenCamera · Fujifilm X-T5](public/assets/hero.png)

Browse 372 camera bodies and 162 lenses (534 items in total) from 21 brands — including Leica, Hasselblad and RICOH PENTAX, plus Chinese lens makers VILTROX, YONGNUO, LAOWA, TTArtisan, 7Artisans, SIRUI, MEIKE, ZHONGYI, Brightin Star and AstrHori. Filter by brand, series, sensor format, mount and budget. In the **Kit Builder**, drag gear onto the board or click **+**. The colored corner badge on each card identifies its mount. Drag a wire between matching body and lens ports or tap the two ports in sequence. Select a connection to see the combined price on each marketplace. Open a product card to compare 7, 30 or 90 days of quotes, or save favorite models.

The **Language** dropdown in the top bar switches between Simplified Chinese, English, Japanese and Korean. The default is Chinese, and your choice is saved in the browser for future visits. Navigation, filters, sorting, cards and flipped highlights, detail/filter/tier dialogs, the Kit Builder, the Compare page, price charts, and kit card previews and exported PNGs all update immediately; filtering and pairing rules still use canonical data values. The **Compare** page puts 2 to 4 bodies or lenses side by side, highlights the best value in each row, offers a differences-only toggle and quick presets, and the lens catalog has quick mount filter buttons.

The gear panel and the board in the Kit Builder can flip independently, and cards on both faces can be dragged. Circular ports stay anchored to the card edge, so flipping never breaks existing connections. The product detail dialog hides its right scrollbar; scroll with the mouse wheel, touch, or keyboard, with the close button always pinned to the top.

Select a wire on the board or pick a pair in the bottom bar, then click **Create kit card**. The front shows the body, lens and total price. Click the card or **Details** to flip it over for gear highlights and per-marketplace quotes. Click **Save image** to export the current side as a 1080 × 1350 PNG. Browsers that support file sharing can also use **Share** to open the system share sheet. Images are generated locally from the latest successfully collected quote snapshot.

The [body catalog](cameras.json) covers 11 brands and 101 series from 2003 to 2026. Choose a brand to filter by series and era, and see a dedicated scene image for each series. Click **Details** on a body card to view its model, series, official announcement date and highlights, and **Flip back** to return to the quote. Use Tab to focus and Enter or Space to flip with a keyboard. Flips switch immediately when reduced motion is enabled in the OS.

**Body sync and New**

At startup and every 12 hours, the service checks the [Kakaku.com newly registered catalog](https://kakaku.com/camera/digital-slr-camera/itemlist.aspx?pdf_so=e2&pdf_ob=0). Run `npm run sync:cameras` manually, or set `CAMERA_SYNC=off` for offline deployments. The script pages by registration date and adds supported bodies registered from 2026 onward, deduplicating by catalog number and brand/model while preserving existing IDs, listing mappings and history. New entries are written to `cameras.json` and images to `public/assets/`, so keep those writable in deployment. If the upstream check fails, the local catalog is used.

**New** covers the six calendar months ending today in Beijing time (inclusive), clamping month-end to the last valid day of the target month. Only exact announcement dates count — registration dates, Japan release dates and collection timestamps are ignored. The script matches official announcements from Canon, Nikon, Fujifilm and Sony automatically; for other models you can add `announced` and `releaseUrl` in the catalog. Models awaiting confirmation are listed without the New badge. For example, [EOS R8 Mark II](https://www.canon.com.cn/info/products/3022.html) shows New from 2026-09-16 through 2027-03-16.

[Lens cards](lens-notes/profiles.js) cover 19 brands and 61 series, each with its [own background](ASSETS.md). Click **Details** to see the name, series, announcement date, focal length, maximum aperture and highlights. Focal lengths follow the manufacturer's marking, variable apertures keep both ends, and cinema lenses show their marked T-stop. Announcement dates retain source precision (some are year-only); when the first year is unconfirmed, the date is shown as **By** that date. Both card faces share the same price tier and border.

Dates in [camera notes](camera-notes/) come from official product announcements, excluding development teasers. Era filters and release sorting use the Japan availability date where known, retaining year, month or day precision. The Hasselblad X1D-50c uses its announcement year for filtering and sorting. A body is marked discontinued only when the manufacturer confirms it; unmarked status is unknown. Bodies without marketplace quotes can still be paired and honestly show **No quote** or a real used-market reference price, updating automatically once live quotes arrive.

> **Taobao and JD.com prices come only from real collection through their official open APIs. No simulated quotes or trends are generated.** Without platform API keys or product IDs, a model shows **No quote**. Bodies with a catalog reference number and no marketplace quote show a public used-market reference price tagged **Used**. Price history accumulates day by day from the first successful collection and never backfills earlier prices.

### Used body reference prices

Used bodies are queried only when neither Taobao nor JD.com has a valid quote, taking the first reliable result in this order:

1. **Zhuanzhuan**. Read-only query of [transaction market data](https://developer.zhuanzhuan.com/docs/zai-pre-shopping/market-price) via the [official MCP gateway](https://open.zhuanzhuan.com/mcp). When currency and bounds are clear, the midpoint of the range is used. If no range is available, the median asking price of matching body-only listings on the first page of [active listing search](https://open.zhuanzhuan.com/docs/zai-pre-shopping/search) is used, deduplicated by listing ID.
2. **Xianyu**. An optional authorized Xianyu listing feed. Skipped when not configured; only body-only records for the same model from the last 24 hours are accepted.
3. **Overseas markets**. Lowest used listing price on [Kakaku.com](https://kakaku.com/camera/digital-slr-camera/itemlist.aspx?pdf_so=d2&pdf_ob=0) by catalog number. For some out-of-stock models, the median transaction price of Certified and Restored cameras over the past 365 days from [Kamerastore](https://kamerastore.com/) is used. Converted to Chinese yuan at the [ECB reference exchange rate](https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml).

Set `ZZ_MCP_TOKEN` in your local `.env` (token only) and start with `npm start`. If authorization fails, the server stops sending further Zhuanzhuan requests for that round and falls back to backup sources. Restart after changing the token. Rate limits, timeouts and network errors fall back automatically and retry in later rounds. Keys are only sent to Zhuanzhuan's official gateway — never commit `.env`.

If you have an authorized Xianyu data provider, set `XIANYU_FEED_URL` to an HTTPS URL returning a JSON array. This endpoint is provided by your data vendor, not a public Xianyu search API. Each record contains `id` (internal ID from [cameras.json](cameras.json)), `infoId` (numeric string), `title` (brand, model and body-only description), `price` (CNY yuan) and `observedAt` (ISO 8601 timestamp with timezone). Your Zhuanzhuan token is never sent to this URL.

The first query runs asynchronously at startup, and the browser refreshes every minute. The server checks unpriced bodies every half hour and stores domestic and overseas results separately in `data/used.sqlite`. Domestic results are valid for 24 hours, overseas results update daily and can be reused for at most 7 days during network outages. When no valid data exists, the card shows **No quote**. Used prices participate in sorting and budget filtering, but are excluded from Taobao/JD price history, the Price Drops list, price tiers and kit totals. Any valid marketplace quote immediately replaces the used price.

## Feature overview

The screenshots below show the **English** interface, captured at a 1440×1000 desktop viewport using the real price snapshot bundled in this repository (`price-snapshot.json`).

<table>
    <tr>
      <td align="center" width="50%"><strong>Catalog</strong><br><img src="docs/screenshots/catalog-en.jpg" alt="Catalog" width="100%"></td>
      <td align="center" width="50%"><strong>Price Drops</strong><br><img src="docs/screenshots/rank-en.jpg" alt="Price Drops" width="100%"></td>
    </tr>
    <tr>
      <td align="center" width="50%"><strong>Kit Builder</strong><br><img src="docs/screenshots/studio-en.jpg" alt="Kit Builder" width="100%"></td>
      <td align="center" width="50%"><strong>Compare</strong><br><img src="docs/screenshots/compare-en.jpg" alt="Compare" width="100%"></td>
    </tr>
    <tr>
      <td align="center" width="50%"><strong>Guide · Brand directory</strong><br><img src="docs/screenshots/guide-en.jpg" alt="Guide · Brand directory" width="100%"></td>
      <td align="center" width="50%"><strong>Guide · Model tree</strong><br><img src="docs/screenshots/guide-brand-en.jpg" alt="Guide · Model tree" width="100%"></td>
    </tr>
    <tr>
      <td align="center" width="50%"><strong>Saved</strong><br><img src="docs/screenshots/saved-en.jpg" alt="Saved" width="100%"></td>
      <td align="center" width="50%"><strong>Item details & price history</strong><br><img src="docs/screenshots/detail-en.jpg" alt="Item details & price history" width="100%"></td>
    </tr>
  </table>

- **Price Drops** filters models whose current valid quote is lower than the comparable quote from 7 days ago. Until at least 7 days of quote history have accumulated (or when nothing has dropped), it shows the real empty state rather than generating simulated quotes or trends.
- Guide navigation, tabs, tree/timeline controls and model metadata follow the selected UI language. Long-form brand articles are currently written in Chinese; non-Chinese interfaces display a short in-page notice explaining this.

## Quick start

Use Node.js 24.14 or a later 24.x release. SQLite is built in, so there are no third-party dependencies to install.

```sh
git clone https://github.com/Flittly/opencamera.git
cd opencamera
npm start
```

Open [the local site](http://127.0.0.1:3000/) in your browser. Run `npm test` for offline tests. Node.js may print a warning that SQLite is experimental.

## Connect marketplace data

Marketplace prices are written only to `data/live.sqlite` and only store quotes actually returned by official APIs — no generated or backfilled history. Without `.env` keys or `listings.json`, the server still starts and defaults to the read-only repository snapshot [price-snapshot.json](price-snapshot.json) to display recent collected quotes, daily trends, and used references (set `PRICE_SNAPSHOT=off` to disable). As soon as any marketplace key and `listings.json` are configured locally, the server switches strictly to local SQLite live mode and ignores the snapshot. Maintainers can run `npm run snapshot` to export a fresh snapshot (without keys or external item IDs).

1. Use an approved app to access [Taobao Product Detail Upgrade](https://open.alitrip.com/docs/api.htm?apiId=64763) and [JD Union promotional product query](https://jos.jd.com/jdunion). Confirm the app is permitted for price comparison, scheduled requests, retention and display, and set your polling period within quota.
2. Copy [.env.example](.env.example) to a local `.env` and fill in each platform's App Key and Secret. If using only one platform, leave the other platform's keys and `listings.json` entries empty. Keys are read only by the server.
3. Copy [listings.example.json](listings.example.json) to `listings.json`. Keys use internal IDs from [cameras.json](cameras.json) / [catalog.js](catalog.js). `jd` is the JD SKU string; `tb` is the new-format Taobao affiliate item ID string (like `xxxx-xxxx`, taken from the `id` parameter of a union promotion link `uland.taobao.com/item/edetail?id=…`; numeric main-site item IDs are no longer accepted). Currently each model maps to one listing per marketplace. Verify the shop, model, color, body-only vs kit, and warranty version one by one. For multi-variant Taobao listings the item-level price can be the starting price, so prefer single-variant links.
4. Start or restart `npm start`. The service fetches immediately and then polls every 15 minutes by default (adjust with `INTERVAL_MINUTES`). Use `/api/products` to check prices, per-platform config status (`collector.sources`) and sample times, and `/api/history?id=a74&days=7` to confirm new samples are stored. Spot-check the first batch against product pages on both platforms. If prices are missing, check logs, promotion eligibility and authorization. The **Search** links in the UI open keyword searches and do not guarantee the recorded seller appears.
5. Once keyword search permission is approved, `npm run candidates` generates listing candidates in batches so you don't search by hand. `npm run candidates -- --plan` only lists search terms and scope in priority order without making requests: T1 mainstream full-frame bodies and native-mount lenses, T2 APS-C / M4/3 / L mount, T3 Chinese lens brands, T4 medium format, rangefinders and classic/niche models. Searching requires `TB_ADZONE_ID` in `.env` (the last numeric segment of ad-slot ID `mm_xxx_xxx_number`) plus the **Taobao affiliate promoter item material** permission (`taobao.tbk.dg.material.optional.upgrade`); JD requires `jd.union.open.goods.query`. Batch with `--brand`, `--series`, `--kind` and `--limit`, e.g. `npm run candidates -- --platforms tb --limit 30`. The script filters out used items, accessories and wrong models, penalizes and flags bundles, non-mainland-China stock and abnormal prices in `candidates.md`. After opening links to verify, change `choice` in `candidates.json` to a candidate index (such as `0`) or an item ID, then run `npm run candidates -- --apply` (with `--dry-run` to preview) to write `listings.json` and restart `npm start`. `--refresh` re-searches already-mapped models while keeping existing choices where possible. History still starts at the first successful collection and never backfills earlier data.

## Reading prices

- Kit cards add the valid body and lens quotes on the same marketplace, then take the lowest total across marketplaces. Below ¥10,000 is **Iron**, from ¥10,000 **Bronze**, from ¥20,000 **Silver**, and from ¥30,000 **Gold**. When no marketplace has a complete set of valid quotes, the card shows **Unrated** and can still be saved.

- Click **Price tiers** next to the item count to view price bands and filter bodies or lenses. [Tiers](public/tiers.js) track the current lowest valid quote and indicate price band only. With no quote or all quotes stale, a card keeps a plain white border and no tier. Starting thresholds below are inclusive, and reaching the next threshold upgrades automatically.

  | Tier | Border | Body | Lens |
  | --- | --- | ---: | ---: |
  | B | Silver gray | Under ¥6,000 | Under ¥2,000 |
  | A | Ice blue | ¥6,000 and up | ¥2,000 and up |
  | S | Amethyst | ¥12,000 and up | ¥5,000 and up |
  | SS | Gold | ¥20,000 and up | ¥10,000 and up |
  | SSS | Holographic foil | ¥40,000 and up | ¥20,000 and up |

- Taobao uses `taobao.tbk.item.info.upgrade.get` and keeps `price_promotion_info.zk_final_price`. JD uses `unitPrice` from `jd.union.open.goods.promotiongoodsinfo.query`. The two pricing bases may differ, and the final payment is affected by address, coupons, membership and stock.
- The database stores integer cents and millisecond timestamps, keyed by gear, marketplace, external item ID and sample time. Changing an item mapping starts a new curve rather than carrying over the old one. Timeouts and API errors back off independently per platform up to 16 polling intervals. Invalid quotes are skipped; quotes older than two polling intervals are marked stale and excluded from current lowest prices and kit totals.
- Cards show the lower of the two valid marketplace quotes. The mini sparkline uses the lower of each marketplace's last sample per day over the past 30 calendar days (Beijing time). Change compares against the comparable end-of-day value seven days ago and is omitted when data is missing. Details show individual samples over 7, 30 or 90 days. Kit totals add the two valid quotes on the same marketplace and exclude basket discounts.
- The [catalog](catalog.js) matches by native mount and format: full-frame lenses pair with full-frame or APS-C bodies on the same mount, APS-C-only lenses pair only with APS-C bodies, and medium format and M4/3 each match their own format. Adapters are out of scope. Some body photos include a lens, but body prices cover the body only.

## Architecture

| Dimension | Pure frontend | Frontend + backend split in this project |
| --- | --- | --- |
| Cross-origin | Browser needs target-site CORS permission and cannot keep app secrets | Browser reads same-origin API; server sends signed requests to official APIs |
| Storage | IndexedDB can cache on one device but is lost when cleared by the user | SQLite stores quotes centrally; favorites, board layout and connections stay in the browser |
| Scheduled collection | Closing or sleeping tabs breaks timers | Persistent server schedules independently; requires process uptime and persistent data directory |
| History queries | Only local observations available | Indexed by item, platform and time, shared across users |
| Anti-bot & rate limits | Every browser repeats requests; hard to enforce one quota | Authorized batch API calls with per-platform backoff; contact platform support for login verification or insufficient permissions |

For small scale, a single-process server suffices and the browser refreshes the visible catalog once a minute. Samples are not produced while the single process is down. To scale, move collection to dedicated worker processes with centralized scheduling and deduplication, migrate to PostgreSQL, and cache hot queries on demand. Configure log alerts, secret management, backups and platform-compliant retention before production deployment.

[Logo design, image credits and usage notes](ASSETS.md)
