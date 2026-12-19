<p align="center">
  <img src="public/assets/logo.svg" width="76" height="76" alt="OpenCamera">
</p>
<h1 align="center">OpenCamera</h1>
<p align="center">Pair a camera with a lens and track prices on Taobao and JD.com.</p>

[中文](README.md) · **English** · [日本語](README.ja.md) · [한국어](README.ko.md)

![OpenCamera · Fujifilm X-T5](public/assets/hero.png)

Browse 256 camera bodies and 162 lenses from 20 brands, including Leica, Hasselblad and Ricoh (PENTAX), as well as Chinese lens makers VILTROX, YONGNUO, LAOWA, TTArtisan, 7Artisans, SIRUI, MEIKE, ZHONGYI, Brightin Star and AstrHori. Filter by series, sensor format, mount or budget. In **搭配室**, drag gear onto the board or click **+**. Each colored corner identifies a mount. Drag between matching body and lens ports or tap the two ports in sequence. Select a connection to compare kit totals by marketplace. Open a product card to compare 7, 30 or 90 days of prices, or save a model to your favorites.

The [body catalog](cameras.json) spans 10 brands and 80 series from 2008 to 2025. Choose a brand to filter by series and year. Dates refer to availability in Japan and retain the precision of the source. The Hasselblad X1D-50c lists its announcement year. Only manufacturer-confirmed discontinued bodies carry a label. Unmarked status is unknown. Older bodies without demo prices still support pairing and live listings.

> **The demo generates 90 days of sample prices.** Live collection requires approved API access and product IDs. The integrations have been tested with simulated responses only. The website interface is in Simplified Chinese.

## Quick start

Use Node.js 24.14 or a later 24.x release. SQLite is built in. There are no third-party packages to install.

```sh
git clone https://github.com/Flittly/opencamera.git
cd opencamera
npm start
```

Open [the local site](http://127.0.0.1:3000/). Run `npm test` for the offline test suite. Node.js may print an experimental SQLite warning.

## Connect marketplace data

Demo data lives in `data/demo.sqlite`. The collector writes to `data/live.sqlite` starting with its first successful observation. It does not backfill earlier prices.

1. Obtain access to [Taobao product details](https://open.alitrip.com/docs/api.htm?apiId=64763) and [JD Union product queries](https://jos.jd.com/jdunion) for the marketplaces you want to use. Check that your permissions cover comparison, scheduled requests, storage and display. Set a polling interval within your quota.
2. Copy [.env.example](.env.example) to `.env`. Keep `PRICE_MODE=live` and enter the app key and secret for each enabled platform. Only the server reads the credentials. Leave the product IDs for unused platforms blank.
3. Copy [listings.example.json](listings.example.json) to `listings.json`. Use the internal IDs from [cameras.json](cameras.json) / [catalog.js](catalog.js) as keys. Enter the JD SKU in `jd` and the Taobao affiliate item ID in `tb`, both as strings. Each model maps to one listing per marketplace. Check the seller, color, warranty and whether the listing includes a lens. Prefer single-variant listings because Taobao may report a starting price.
4. Restart with `npm start`. The server polls immediately and then every 15 minutes by default. Change `INTERVAL_MINUTES` to adjust the interval. Check `/api/products` for prices and timestamps and `/api/history?id=a74&days=7` for new samples. Compare the first results with the exact listings. If prices are missing, check logs, affiliate eligibility and permissions. The **去搜索** links open keyword searches and may show other sellers.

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
