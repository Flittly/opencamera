<p align="center">
  <img src="public/assets/logo.svg" width="76" height="76" alt="OpenCamera">
</p>
<h1 align="center">OpenCamera</h1>
<p align="center">选机身，配镜头，追踪淘宝和京东的价格变化。</p>

**中文** · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

![OpenCamera · Fujifilm X-T5](public/assets/hero.png)

在 21 个品牌的 372 款机身和 162 款镜头（共 534 件器材，含徕卡、哈苏、理光 PENTAX，以及唯卓仕、永诺、老蛙、铭匠、七工匠、思锐、美科、中一光学、星曜、岩石星等国产镜头品牌）中，按系列、画幅、卡口和预算筛选。在「搭配室」中拖入器材，或点「+」添加。卡片左上角的颜色和字母代表卡口。拖动连线或依次点选同色的机身和镜头端口，即可搭配。选中连线可查看该组合在各平台的总价。点开器材卡片，可对比近 7、30 或 90 天的报价，也能将喜欢的型号加入收藏。

顶栏「语言」下拉框支持简体中文、English、日本語、한국어互相切换，默认语言为中文，选择结果保存在浏览器本地，下次打开自动沿用。切换后导航、筛选、排序、卡片与翻面特点、详情与筛选弹窗、卡牌等级弹窗、搭配室、对比页、价格走势以及套装卡预览和导出的 PNG 图片都会同步更新为所选语言；内部筛选与搭配规则仍按原始数据判定，不受显示语言影响。「对比」页支持并排对比 2 至 4 款机身或镜头，自动标出同项更优值，支持只看差异项和热门方案快捷对比；镜头目录还提供按卡口筛选的快捷按钮。

搭配室的器材栏和画板都可以独立翻面，卡片两面均可拖动。画板上的圆形端口固定在卡片边缘，翻面不会改变已连好的搭配。器材详情隐藏了右侧滚动条，可以用滚轮、触屏滑动或键盘翻页查看下方内容，关闭按钮始终保留在顶部。

选中画板连线或在底部切换搭配，点「生成套装卡」。正面展示机身、镜头和总价，点卡片或「翻面」可查看器材特点与分平台报价。点「保存图片」会将当前一面导出为 1080 × 1350 的 PNG。支持文件分享的浏览器还可点「分享」打开系统分享菜单。图片在本地生成，价格取自最近一次成功采集的报价快照。

[机身目录](cameras.json) 收录 11 个品牌、101 个系列，覆盖 2003 至 2026 年。选择品牌后可按系列和年代浏览。每个系列都有专属场景图。点机身卡片上的「翻面」可查看型号、系列、正式发布日期和主要特点，点「翻回」返回报价。键盘可用 Tab 选中按钮后按 Enter 或空格翻面。系统开启「减少动态效果」时会直接切换。

**机身同步与 New**

服务启动时和每 12 小时检查一次[価格.com 新登记目录](https://kakaku.com/camera/digital-slr-camera/itemlist.aspx?pdf_so=e2&pdf_ob=0)。手动运行 `npm run sync:cameras`，离线环境可设 `CAMERA_SYNC=off`。脚本按登记日期分页，补录 2026 年起登记的受支持机身，按商品编号和品牌型号去重，保留已有 ID、报价配置与历史。新增款写入 `cameras.json`，图片保存到 `public/assets/`，部署时需保留写权限。上游失败时沿用本地目录。

New 以北京时间当天为终点，向前推 6 个日历月，月末取目标月最后一个有效日，含首尾。仅使用精确到日的正式发布日。登记日期、日本上市日期和采集时间不参与判定。脚本自动匹配佳能、尼康、富士、索尼的厂商公告，其余型号可在目录中补录 `announced` 和 `releaseUrl`。公告待核实的机型先入库，暂不标 New。例如 [EOS R8 Mark II](https://www.canon.com.cn/info/products/3022.html) 在 2026-09-16 至 2027-03-16 显示 New。

[镜头卡片](lens-notes/profiles.js) 覆盖 19 个品牌、61 个系列，每个系列都有[独立背景](ASSETS.md#镜头系列背景)。点「翻面」可查看名称、系列、发布时间、焦段、最大光圈和特点。焦段按镜头标称值显示，浮动光圈保留两端数值，电影镜头按原标记显示 T 值。发布时间按型号记录，部分只精确到年，无法确认首发年份的标注为「不晚于」。卡片两面沿用相同的价位等级和镶边。

[机型介绍](camera-notes/) 中的发布时间采用正式产品公告月份，排除研发预告。年代筛选和上市排序仍以日本上市时间为主，保留资料中的年、月或日精度。哈苏 X1D-50c 以发布年份参与筛选和排序。只有厂商明确确认的单机身才标记停产，未标注的状态未知。未配置平台报价的机型仍可搭配，页面如实显示「暂无报价」或真实二手参考价，接入实时报价后自动更新。

> **淘宝、京东价格只来自官方开放接口的真实采集，不生成任何模拟报价或模拟走势。** 未配置平台密钥或商品 ID 时，对应型号显示「暂无报价」；有机身编号且无平台报价时，显示带「二手」标签的公开市场参考价。历史走势从首次成功采集开始逐日积累，不回填接入前的数据。

### 二手机身参考价

仅在淘宝和京东都没有有效报价时查询二手机身。每款机身按以下顺序取首个可靠结果。

1. **转转**。通过[官方 MCP 网关](https://open.zhuanzhuan.com/mcp)只读查询[成交行情](https://developer.zhuanzhuan.com/docs/zai-pre-shopping/market-price)。明确币种和上下限后，取区间中点作为参考价。若无可用区间，使用[在售搜索](https://open.zhuanzhuan.com/docs/zai-pre-shopping/search)首屏中匹配品牌和型号的单机身挂牌中位数，按商品 ID 去重。
2. **闲鱼**。可选接入授权的闲鱼挂牌数据源。未配置则跳过。只接受最近 24 小时内的同型号单机身记录。
3. **海外市场**。按商品编号查找 [価格.com](https://kakaku.com/camera/digital-slr-camera/itemlist.aspx?pdf_so=d2&pdf_ob=0) 日本二手最低挂牌价。部分缺货型号另从 [Kamerastore](https://kamerastore.com/) 取近 365 天 Certified 和 Restored 成交价中位数。按[欧洲央行参考汇率](https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml)折算成人民币元。

在本地 `.env` 设置 `ZZ_MCP_TOKEN`，只填令牌本身，使用 `npm start` 启动。遇到授权失效时，服务端停止向转转发送本轮后续请求并启用备用来源。更换令牌后重启服务。限流、超时或网络中断时自动回退，后续轮次再尝试。密钥只用于转转官方网关，勿提交 `.env`。

如有获授权的闲鱼数据服务，可将 `XIANYU_FEED_URL` 设为返回 JSON 数组的 HTTPS 地址。该地址由数据提供方提供，并非闲鱼公开搜索接口。每条记录包含 `id`（[机身目录](cameras.json) 内部 ID）、`infoId`（数字字符串）、`title`（品牌、型号及机身描述）、`price`（人民币元）、`observedAt`（含时区的 ISO 8601 时间）。不向该地址发送转转令牌。

首次启动异步查询，浏览器每分钟刷新。服务端每半小时检查缺价机身，国内和海外结果分开存入 `data/used.sqlite`。国内有效期 24 小时，海外每天更新，网络异常时最多沿用 7 天。均无有效数据时显示「暂无报价」。二手价参与排序和预算筛选，排除在淘宝、京东历史走势、降价榜、卡牌等级及套装合计之外。任一平台恢复有效报价即隐藏二手价。

## 功能预览

以下截图对应**简体中文**界面，使用仓库自带的真实价格快照（`price-snapshot.json`）在 1440×1000 桌面视口下实拍，展示顶栏各功能入口与详情弹窗。

<table>
    <tr>
      <td align="center" width="50%"><strong>器材库</strong><br><img src="docs/screenshots/catalog-zh.jpg" alt="器材库" width="100%"></td>
      <td align="center" width="50%"><strong>降价榜</strong><br><img src="docs/screenshots/rank-zh.jpg" alt="降价榜" width="100%"></td>
    </tr>
    <tr>
      <td align="center" width="50%"><strong>搭配室</strong><br><img src="docs/screenshots/studio-zh.jpg" alt="搭配室" width="100%"></td>
      <td align="center" width="50%"><strong>对比</strong><br><img src="docs/screenshots/compare-zh.jpg" alt="对比" width="100%"></td>
    </tr>
    <tr>
      <td align="center" width="50%"><strong>科普 · 品牌指南</strong><br><img src="docs/screenshots/guide-zh.jpg" alt="科普 · 品牌指南" width="100%"></td>
      <td align="center" width="50%"><strong>科普 · 型号树状图</strong><br><img src="docs/screenshots/guide-brand-zh.jpg" alt="科普 · 型号树状图" width="100%"></td>
    </tr>
    <tr>
      <td align="center" width="50%"><strong>我的收藏</strong><br><img src="docs/screenshots/saved-zh.jpg" alt="我的收藏" width="100%"></td>
      <td align="center" width="50%"><strong>器材详情与价格走势</strong><br><img src="docs/screenshots/detail-zh.jpg" alt="器材详情与价格走势" width="100%"></td>
    </tr>
  </table>

- 「降价榜」按近 7 天报价变化筛选（当前有效报价对比 7 天前同口径报价）。当报价历史累计未满 7 天或暂无降价型号时，页面如实显示空状态，不生成模拟报价或模拟走势。
- 科普页的四语界面标签（导航、栏目、树状图/时间线按钮、规格与型号信息）会随语言切换；品牌长文介绍正文目前为中文原创稿，非中文界面下会显示相应说明条。

## 快速开始

使用 Node.js 24.14 或更新的 24.x 版本。项目使用内置 SQLite，无需安装第三方依赖。

```sh
git clone https://github.com/Flittly/opencamera.git
cd opencamera
npm start
```

在浏览器中打开 [本地站点](http://127.0.0.1:3000/)。运行 `npm test` 可执行离线测试。Node.js 可能会提示 SQLite 处于实验阶段。

## 数据接入

平台价格只写入 `data/live.sqlite`，只保存官方接口实际返回的报价，不生成也不补造接入以前的价格。没有 `.env` 密钥或 `listings.json` 时服务仍可启动：默认读取仓库自带的只读快照 [price-snapshot.json](price-snapshot.json) 展示近期真实报价、日级走势与二手参考价（可设 `PRICE_SNAPSHOT=off` 关闭）；只要本机配置了任意平台密钥和 `listings.json`，服务端就会严格切换为本地 SQLite 实时模式，不再读取快照。维护者可运行 `npm run snapshot` 从本地库重新导出快照（不含密钥和外部商品 ID）。

1. 用获得权限的应用开通[淘宝客商品详情升级版](https://open.alitrip.com/docs/api.htm?apiId=64763)及[京东联盟推广商品查询](https://jos.jd.com/jdunion)。确认应用获准用于比价、定时调用、留存和展示报价，按配额设定周期。
2. 从 [.env.example](.env.example) 创建本地 `.env`，在本机填写各平台 App Key 和 Secret。只接入单个平台时，另一平台的密钥和 `listings.json` 条目留空。密钥仅由服务端读取。
3. 从 [listings.example.json](listings.example.json) 创建 `listings.json`。每个条目使用 [cameras.json](cameras.json) / [catalog.js](catalog.js) 的内部 ID，`jd` 为京东 SKU 字符串，`tb` 为淘宝客新商品 ID 字符串（形如 `xxxx-xxxx`，取自联盟后台推广链接 `uland.taobao.com/item/edetail?id=…` 的 `id` 参数；主站数字商品 ID 已不再被接口接受）。当前每平台每型号对应一个商品。请逐项核对店铺、型号、颜色、单机身或套机、保修版本。淘宝多规格商品的商品级价格可能是起价，优先配置单规格链接。
4. 启动或重启 `npm start`，服务立即请求，然后默认每 15 分钟轮询。可用 `INTERVAL_MINUTES` 调整。用 `/api/products` 核实价格、各平台配置状态（`collector.sources`）与采样时间，用 `/api/history?id=a74&days=7` 核实后续采样入库。对照两家平台的商品页抽查首批数据。未返回价格时检查日志、商品推广状态和授权。前端的「去搜索」跳转关键词搜索，不能保证结果与记录的店铺一致。
5. 关键词搜索权限开通后，可用 `npm run candidates` 批量生成候选，不必逐个手搜。`npm run candidates -- --plan` 只按优先级列出搜索词与范围，不发请求：T1 主流全画幅机身与原生卡口镜头，T2 APS-C / M4/3 / L 卡口，T3 国产镜头，T4 中画幅、旁轴与经典/小众型号。搜索需在 `.env` 填 `TB_ADZONE_ID`（推广位 `mm_xxx_xxx_数字` 的最后一段）并开通「淘宝客【推广者】商品物料获取」（`taobao.tbk.dg.material.optional.upgrade`）；京东需开通 `jd.union.open.goods.query`。可用 `--brand`、`--series`、`--kind`、`--limit` 分批，例如 `npm run candidates -- --platforms tb --limit 30`。脚本会排除二手、配件和不符型号，对套机、非国行、价格异常等扣分并标记在 `candidates.md`；逐项点开链接核对后，把 `candidates.json` 条目的 `choice` 改为候选序号（如 `0`）或商品 ID，再运行 `npm run candidates -- --apply`（可加 `--dry-run` 预览）写入 `listings.json`，重启 `npm start` 生效。`--refresh` 可重新搜索已有映射的款式并尽量保留原选择。历史走势仍从首次成功采集开始，不补造接入前数据。

## 价格定义

- 套装卡按同一平台的机身与镜头有效报价相加，再取各平台合计中的最低值。低于 ¥10,000 为铁包，¥10,000 起为铜包，¥20,000 起为银包，¥30,000 起为金包。各平台都缺少完整有效报价时卡片显示「待定级」，仍可保存。

- 点器材数量旁的「卡牌等级」可查看价位并筛选机身或镜头。[等级](public/tiers.js) 随当前最低有效报价更新，只表示价位。暂无报价或所有报价过期时，卡片保留白边，不定级。下表中的起价含本数，达到下一档起价时自动升档。

  | 等级 | 镶边 | 机身 | 镜头 |
  | --- | --- | ---: | ---: |
  | B | 银灰 | 低于 ¥6,000 | 低于 ¥2,000 |
  | A | 冰蓝 | ¥6,000 起 | ¥2,000 起 |
  | S | 紫晶 | ¥12,000 起 | ¥5,000 起 |
  | SS | 鎏金 | ¥20,000 起 | ¥10,000 起 |
  | SSS | 全息彩箔 | ¥40,000 起 | ¥20,000 起 |

- 淘宝使用 `taobao.tbk.item.info.upgrade.get`，保留 `price_promotion_info.zk_final_price`。京东使用 `jd.union.open.goods.promotiongoodsinfo.query` 的 `unitPrice`。两种标价口径可能有差异。实际支付受地址、优惠券、会员和库存影响。
- 数据库存储整数分与毫秒时间戳，按器材、平台、外部商品 ID 和采样时间区分。更换商品映射后不沿用原商品曲线。超时或接口异常按平台独立退避，最多等待 16 倍采样周期。无效报价跳过，超过两次采样周期的报价标记过期，排除在当前最低价与套装合计之外。
- 卡片显示两家有效报价中的低价。小图取北京时间近 30 个自然日各平台最后一次采样的较低值。涨跌与七天前的同口径日末值比较，缺样不计算。详情展示 7、30 或 90 天内各次采样，套装价为同平台两件商品有效报价相加，不包含满减。
- [器材库](catalog.js) 按原生卡口和画幅匹配：全画幅镜头可搭配同卡口全画幅或 APS-C 机身，APS-C 专用镜头只搭配 APS-C 机身，中画幅与 M4/3 各自匹配同画幅。转接环不在搭配范围内。部分机身配图含镜头，机身价格只计单机。

## 架构选择

| 维度 | 纯前端 | 本项目的前后端分工 |
| --- | --- | --- |
| 跨域 | 浏览器需目标站允许跨域读取，无法保密应用密钥 | 浏览器只读同源 API，服务端向官方接口发送签名请求 |
| 存储 | IndexedDB 可做单设备缓存，用户清理后丢失 | SQLite 统一保存报价，收藏、画板布局和连线仍保存在浏览器 |
| 定时采集 | 页面关闭或后台休眠会影响计时器 | 常驻服务独立调度，需保证进程运行及数据目录持久化 |
| 历史查询 | 仅能查询本机取得的数据 | 索引按商品、平台和时间查询，多用户共用记录 |
| 反爬与限流 | 各浏览器重复请求，难以统一配额 | 授权接口批量请求，按平台退避。遇到登录验证或权限不足应联系平台开通 |

小规模采用单进程服务，浏览器每分钟刷新可见目录。单进程停机期间不会产生采样。扩容时把采集移至独立任务进程，统一调度去重并迁移到 PostgreSQL，按需缓存热点查询。生产部署前设置日志告警、密钥管理、备份和符合平台要求的留存周期。

[标志设计、图片来源及使用说明](ASSETS.md)
