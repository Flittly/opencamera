<p align="center">
  <img src="public/assets/logo.svg" width="76" height="76" alt="OpenCamera">
</p>
<h1 align="center">OpenCamera</h1>
<p align="center">Pair a camera with a lens and track prices on Taobao and JD.com.</p>

[中文](README.md) · **English** · [日本語](README.ja.md) · [한국어](README.ko.md)

![OpenCamera · Fujifilm X-T5](public/assets/hero.png)

Browse 269 camera bodies and 162 lenses from 21 brands, including Leica, Hasselblad and Ricoh (PENTAX), as well as Chinese lens makers VILTROX, YONGNUO, LAOWA, TTArtisan, 7Artisans, SIRUI, MEIKE, ZHONGYI, Brightin Star and AstrHori. Filter by series, sensor format, mount or budget. In **搭配室**, drag gear onto the board or click **+**. Each colored corner identifies a mount. Drag between matching body and lens ports or tap the two ports in sequence. Select a connection to compare kit totals by marketplace. Open a product card to compare 7, 30 or 90 days of prices, or save a model to your favorites.

The [body catalog](cameras.json) spans 11 brands and 84 series from 2008 to 2026. Choose a brand to filter by series and year. Dates refer to availability in Japan and retain the precision of the source. The Hasselblad X1D-50c lists its announcement year. Only manufacturer-confirmed discontinued bodies carry a label. Unmarked status is unknown. Bodies without configured marketplace quotes still support pairing and are shown as unavailable or with a real used-market reference price.

The server checks Kakaku for newly registered bodies at startup and every 12 hours. Run `npm run sync:cameras` manually or set `CAMERA_SYNC=off` to disable polling. **New** covers the six calendar months ending today in Beijing, inclusive, clamping to the last valid day of the month. Only confirmed announcement days count. Listings without one remain visible without the badge.

> **Taobao and JD prices come only from real collection through their official APIs; no simulated quotes or charts are generated.** Without platform credentials or product IDs, models show "暂无报价" (no quote). Bodies with a reference ID and no marketplace quote show a real used-market price marked "二手". Price history accumulates from the first successful observation and never backfills earlier prices.

## Quick start

Use Node.js 24.14 or a later 24.x release. SQLite is built in. There are no third-party packages to install.

```sh
git clone https://github.com/Flittly/opencamera.git
cd opencamera
npm start
```

Open [the local site](http://127.0.0.1:3000/). Run `npm test` for the offline test suite. Node.js may print an experimental SQLite warning.

## Connect marketplace data

Marketplace prices are stored in `data/live.sqlite` and only contain quotes actually returned by the official APIs. The server does not generate or backfill earlier prices. Without configuration it still starts; pages show real used-market references and "暂无报价", while logs explain which platforms were skipped and what is missing.

1. Obtain access to [Taobao product details](https://open.alitrip.com/docs/api.htm?apiId=64763) and [JD Union product queries](https://jos.jd.com/jdunion) for the marketplaces you want to use. Check that your permissions cover comparison, scheduled requests, storage and display. Set a polling interval within your quota.
2. Copy [.env.example](.env.example) to `.env` and enter the app key and secret for each enabled platform. Only the server reads the credentials. If you use a single platform, leave the other platform's credentials and `listings.json` entries blank.
3. Copy [listings.example.json](listings.example.json) to `listings.json`. Use the internal IDs from [cameras.json](cameras.json) / [catalog.js](catalog.js) as keys. Enter the JD SKU in `jd` and the Taobao affiliate new-format item ID in `tb`, both as strings. The new item ID looks like `xxxx-xxxx` and is the `id` parameter of a union promotion link `uland.taobao.com/item/edetail?id=…`; numeric main-site item IDs are no longer accepted. Each model maps to one listing per marketplace. Check the seller, color, warranty and whether the listing includes a lens. Prefer single-variant listings because Taobao may report a starting price.
4. Restart with `npm start`. The server polls immediately and then every 15 minutes by default. Change `INTERVAL_MINUTES` to adjust the interval. Check `/api/products` for prices, per-platform collector status (`collector.sources`) and timestamps, and `/api/history?id=a74&days=7` for new samples. Compare the first results with the exact listings. If prices are missing, check logs, affiliate eligibility and permissions. The **去搜索** links open keyword searches and may show other sellers.
5. Once keyword search permission is granted, `npm run candidates` finds listing candidates in batches instead of searching by hand. `npm run candidates -- --plan` only prints the generated search terms and scope in priority order without calling any API: T1 mainstream full-frame bodies and native-mount lenses, T2 APS-C / M4/3 / L-mount, T3 Chinese lens makers, T4 medium format, rangefinders and classic or niche models. Searching needs `TB_ADZONE_ID` in `.env` (the last segment of an affiliate ad-slot ID `mm_xxx_xxx_number`) and the Taobao affiliate material search permission (`taobao.tbk.dg.material.optional.upgrade`); JD needs `jd.union.open.goods.query`. Limit a batch with `--brand`, `--series`, `--kind` and `--limit`, for example `npm run candidates -- --platforms tb --limit 30`. The script drops used items, accessories and mismatched models, penalises bundles, non-mainland-China stock and abnormal prices, and lists those flags in `candidates.md`. Review each linked listing, change the entry's `choice` in `candidates.json` to a candidate index (such as `0`) or an item ID, then run `npm run candidates -- --apply` (`--dry-run` previews) to write `listings.json` and restart `npm start`. `--refresh` re-searches models that already have a mapping while keeping existing choices when possible. History still starts at the first successful collection and never backfills earlier days.

## Reading prices

- Taobao uses `price_promotion_info.zk_final_price` from `taobao.tbk.item.info.upgrade.get` in comparison mode. JD uses `unitPrice` from `jd.union.open.goods.promotiongoodsinfo.query`. Discounts may differ. Location, coupons, membership and stock can change the checkout total.
- Prices are integer hundredths of a yuan. Each sample is keyed by product, marketplace, listing ID and timestamp in milliseconds. Changing the listing starts a separate series. The collector skips invalid prices and backs off independently per platform for up to 16 polling intervals. Prices older than two intervals are excluded from current prices and kit totals.
- Cards show the lowest valid quote. The 30-day chart compares each marketplace’s last sample of the day in Beijing time and plots the lower price. The percentage compares the current price with that daily value seven days ago. Missing data leaves the percentage blank. Detail charts show individual samples. Kit totals add two prices from the same marketplace before basket discounts.
- Matching uses the native mount and sensor coverage: full-frame lenses fit full-frame or APS-C bodies of the same mount, APS-C-only lenses fit APS-C bodies only, and medium format and M4/3 lenses match their own formats. Adapters are not supported. A body photo may show a lens even when the price covers the body alone.

## Why a backend?

| Concern | Browser only | OpenCamera |
| --- | --- | --- |
| Cross-origin requests | Requires CORS access and exposes embedded secrets | The browser calls its own origin. The server signs marketplace requests. |
| Storage | Local data can be cleared | SQLite stores shared quotes. Favorites, node positions and connections stay in the browser. |
| Scheduling | Tabs can sleep or close | A running server collects samples independently. |
| History | Limited to local observations | Indexed queries share history across devices. |
| Rate limits | Each visitor repeats requests | The server batches approved API calls and backs off per platform. |

The visible catalog refreshes once a minute in live mode. Keep the process running and persist the data directory. Downtime leaves gaps. For larger deployments, move collection to a dedicated worker with a single scheduler, migrate to PostgreSQL and cache frequent queries. Configure monitoring, backups, secret management and retention policies before deployment.

[Logo design, image credits and usage notes](ASSETS.md)
