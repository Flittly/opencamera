// Four-language UI strings and display helpers. Default language stays Chinese.
export const LANGS = ['zh', 'en', 'ja', 'ko']
export const LANG_TAGS = { zh: 'zh-CN', en: 'en', ja: 'ja', ko: 'ko' }
const STORAGE_KEY = 'oc:lang'

const dict = {
  zh: {
    docTitle: 'OpenCamera · 相机与镜头选购',
    navHome: '器材库', navRank: '降价榜', navKit: '搭配室', navCompare: '对比',
    langLabel: '语言', searchPh: '搜索机身、镜头', searchAria: '搜索机身、镜头',
    saved: '我的收藏', heroTitle: '找到你的理想搭配',
    heroSubA: '自由组合机身与镜头', heroComma: '，', heroSubB: '追踪淘宝、京东价格走势',
    startKit: '开始搭配', cameraTab: '机身', lensTab: '镜头',
    filterBtn: '筛选', sortAria: '排序', sortDefault: '综合推荐', sortCheap: '价格升序', sortCostly: '价格降序',
    sortDrop: '降幅最大', sortNewest: '上市最新', sortOldest: '上市最早',
    brandAria: '品牌', mountAria: '卡口', seriesAria: '系列', allBrands: '全部品牌', allMounts: '全部卡口',
    brandLabel: '品牌', mountLabel: '卡口', allSeries: '全部系列', allMountShort: '全部',
    tiersBtn: '卡牌等级', eraAria: '机型年代', eraAll: '全部年代', eraNew: '近半年发布', eraRecent: '2021 年起',
    eraHistory: '2020 年及以前', eraEarly: '2015 年及以前', retired: '已确认停产',
    more: '加载更多', moreCount: '加载更多（{shown} / {total}）', resultCount: '{n} 款{kind}',
    rankTitle: '降价榜 <small>近 7 天</small>', savedTitle: '我的收藏',
    eraTitle: '近半年发布 · {start} 至 {today}（北京时间，含首尾）',
    statusLive: '实时采集', statusWaiting: '等待首次采集', statusNoKey: '缺少平台密钥',
    statusNoId: '未配置商品 ID', statusOff: '未配置平台采集', loadFailed: '加载失败', retry: '重新加载',
    statusSnapshot: '价格快照 · {date}',
    statusSnapshotTip: '当前使用仓库只读价格快照（更新于 {date}）；配置本地 .env 密钥与 listings.json 后自动切换实时采集',
    srcTipNone: '{s}：未配置商品 ID 和应用密钥', srcTipNoId: '{s}：未配置商品 ID',
    srcTipNoKey: '{s}：已配置 {n} 个商品，缺少应用密钥',
    srcTipOk: '{s}：已配置 {n} 个商品，最近采集 {at}', srcTipNever: '{s}：已配置 {n} 个商品，尚未成功采集',
    noQuote: '暂无报价', usedTag: '二手', usedTitle: '二手市场参考价',
    fixedLens: '固定镜头', mountSuffix: '卡口', mountUnit: '{m} 卡口',
    dateY: '年', dateM: '月', dateD: '日',
    favAdd: '收藏', favRemove: '取消收藏', favAdded: '已加入我的收藏', favRemoved: '已取消收藏',
    cmpAdd: '加入对比', cmpAddedTip: '加入对比', cmpRemove: '移出对比', cmpRemoveTip: '已加入对比，点击移出',
    sparkAria: '近30日走势', tierAria: '价位等级 {tier}',
    dateUnknown: '待核实', notLaterThan: '不晚于 {date}',
    fSeries: '所属系列', fAnnounced: '发布时间', fJapanDate: '日本上市', fKind: '机身类型',
    fBuiltLens: '内置镜头', fWeight: '机身重量', fSize: '尺寸（宽 × 高 × 厚）', fStatus: '生产状态',
    discontinuedLabel: '已停产（日本官网）', fFocal: '焦段', fAperture: '最大光圈', fHighlight: '主要特点',
    flipBack: '翻回', flipFront: '翻面', flipBackTitle: '翻回正面', flipFrontTitle: '翻面查看介绍',
    flipAria: '{label}，查看 {name} {side}', frontWord: '正面', introWord: '介绍',
    viewDetail: '查看详情', viewItemAria: '查看 {name} 详情', inspectTip: '拖入画板或点击查看详情',
    deltaTitle: '较七日前', weekShort: '近 7 天',
    emptySaved: '还没有收藏的器材', emptyMatch: '没有匹配的器材',
    viewOtherType: '查看{kind}', browseAll: '浏览全部器材',
    close: '关闭',
    kitModalTitle: '套装卡片', kitFlipAria: '翻面查看搭配详情', kitBackAria: '翻回套装正面',
    kitGenerating: '正在生成套装卡片…', share: '分享', saveImage: '保存图片',
    kitGenFail: '套装图片生成失败，请关闭后重试。', kitFrontSide: '正面', kitBackSide: '背面',
    kitBelow: '低于 ', kitFrom: ' 起', kitTentative: '待定级',
    kitByShopMin: '按同一平台的最低总价分级', kitNoGrade: '缺少同平台有效报价，暂不分级',
    kitSaveTip: ' · 将保存{side}', kitShareFail: '无法打开分享菜单，请先保存图片。',
    kitAltSep: '，',
    tierRangeBelow: '低于 {max}', tierRangeFrom: '{min} 起', tierRangeTo: '{min} 至不足 {max}',
    tierMarkAria: '{tier} 级，机身{body}，镜头{lens}',
    tierGuideTitle: '卡牌等级',
    tierGuideIntro: '等级按淘宝、京东最低有效报价划分。仅有二手参考价或暂无报价的卡片保留白边。',
    tierColLevel: '等级', tierColBody: '机身', tierColLens: '镜头',
    tierGuideFoot: '点选等级筛选{kind}，再次点选可取消。',
    filterTitle: '筛选器材', fmtLabel: '画幅', kindLabel: '机身类型', lensTypeLabel: '镜头类型',
    tierFilterLabel: '卡牌等级', maxPriceLabel: '最高价格（元）', unlimited: '不限',
    reset: '重置', applyFilter: '应用筛选',
    chartEmpty: '暂无价格记录', chartLow: '区间最低 ', chartHigh: '区间最高 ',
    loading: '加载中…', historyFail: '历史记录加载失败，请重试',
    offerGoSearch: '去搜索', staleTag: '已过期 ', priceCompareTitle: '平台比价 <small>以结算价为准</small>',
    trendTitle: '价格走势', dayUnit: '{d} 天',
    inBoardLocate: '在画板中定位', addToBoard: '加入画板', pairLens: '搭配镜头', pairBody: '搭配机身',
    viewCompare: '查看对比',
    shopsTb: '淘宝', shopsJd: '京东',
    kindCamera: '机身', kindLens: '镜头',
    fixedShort: '固定', tierChip: '{t} 级',
    uRange: '成交区间 {low} – {high} · 取中点', uMedian: '在售挂牌中位数 · {n} 条',
    uDomestic: '国内市场 · {date} 采集', uJpMin: '日本最低挂牌 · {yen} 日元',
    uSalesMedian: '近一年 {n} 笔成交中位数 · €{eur}', uLatestSale: ' · 最近成交 {date}',
    uOverseasPre: '海外市场 · {date} 采集 · ', ecbRate: '{date} 欧洲央行汇率',
    kitNameJoin: ' ＋ ',
    // Studio
    stAddGear: '添加器材', stCollapseGear: '收起器材', stCloseShelf: '关闭器材栏',
    stSelectBrandAria: '品牌', stSelectSeriesAria: '系列', stBoard: '搭配画板', stCanvasAria: '器材画板',
    stUndo: '撤销', stRedo: '重做', stArrange: '自动排列', stZoomOut: '缩小', stZoomIn: '放大',
    stFit: '适应画板', stResetZoom: '恢复 100%',
    stLocate: '定位 ', stAdd: '添加 ', stNoMatch: '没有匹配的器材',
    stCount: '{nodes} 件器材 · {links} 组搭配', stKitTotal: '套装合计',
    stConnectHint: '连接机身和镜头后查看套装价格', stCurrentPair: '当前搭配 · {hint}',
    stSwitchPairAria: '切换搭配', stMakeKit: '生成套装卡', stUnlink: '断开当前连线',
    stPickCompat: '选择兼容的{kind} · 点击空白处取消', stDragHint: '拖动节点 · 连接同色端口搭配',
    stStartHint: '从器材栏添加机身或镜头', stRemove: '移除 {name}', stPortAria: '连接 {name}', stPortTitle: '点击或拖动连线',
    stNeedBodyLens: '请选择一台机身和一支镜头', stIncompatible: '卡口或画幅不匹配',
    // Compare
    cmpGroupPrice: '价格与行情', cmpGroupCore: '核心规格', cmpGroupSize: '体积与发布', cmpGroupRelease: '发布与特点',
    cmpLabelPrice: '参考现价', cmpLabelTb: '淘宝实时价', cmpLabelJd: '京东实时价', cmpLabelUsed: '二手参考价',
    cmpLabelChange: '近 7 日走势', cmpLabelTier: '卡牌等级', cmpLabelBrand: '品牌 / 系列', cmpLabelMount: '卡口',
    cmpLabelFormatCam: '传感器画幅', cmpLabelFormatLens: '像场画幅', cmpLabelMp: '有效像素', cmpLabelKind: '机身类型',
    cmpLabelLens: '内置镜头', cmpLabelWeight: '机身重量', cmpLabelSize: '尺寸（宽×高×厚）', cmpLabelAnnounced: '发布时间',
    cmpLabelSaleDate: '日本上市', cmpLabelStatus: '生产状态', cmpLabelSpec: '镜头类型', cmpLabelFocal: '焦段',
    cmpLabelAperture: '最大光圈', cmpLabelHighlight: '主要特点',
    cmpBadgeMin: '最低', cmpBadgeLower: '更低', cmpBadgeBiggerFmt: '更大画幅', cmpBadgeHigher: '更高',
    cmpBadgeLightest: '最轻', cmpBadgeCompact: '更紧凑', cmpBadgeNewest: '最新', cmpBadgeWiderAp: '更大光圈',
    cmpUnrated: '未定级', cmpSwappable: '可换镜头', cmpRetired: '已停产', cmpNotMarkedRetired: '未标注停产',
    cmpOnSale: '在售 / 未标注停产', cmpMpUnit: '{n} 万像素', cmpNewestShort: '最新',
    cmpPreset1: '主流全画幅四强', cmpPreset2: '高像素旗舰对比', cmpPreset3: '热门 APS-C 对比', cmpPreset4: '索尼黑卡 & ZV 卡片机',
    cmpLensPreset1: '四家 24-70mm F2.8', cmpLensPreset2: '四家 50mm F1.8', cmpLensPreset3: '佳能 RF-S 三支对比', cmpLensPreset4: 'RF 第三方手动定焦',
    cmpReplaceSlot: '更换对比位 {n}（当前：{name}）', cmpAddKindToCompare: '添加{kind}到对比（{count}/{max}）',
    cmpSearchPickerPh: '搜索品牌、型号、卡口或焦段…', cmpByBrandAria: '按品牌筛选', cmpBySeriesAria: '按系列筛选', cmpByMountAria: '按卡口筛选',
    cmpMatchCount: '匹配 {n} 款{kind}', cmpChosen: '已选', cmpChoose: '选择', cmpNoMatch: '没有找到匹配的器材',
    cmpFirst80: '仅展示前 80 款，可输入关键词或筛选品牌/卡口缩小范围',
    cmpPickFirst: '选择第 1 款{kind}', cmpPickAnother: '再选 1 款即可对比', cmpRangeTip: '2–{max} 款均可对比',
    cmpReplaceBtn: '更换', cmpGoKit: '去搭配', cmpTableAria: '{kind}参数对比表', cmpNoDiff: '所选机型在此筛选下没有差异项',
    cmpEmptyGuide: '选择 <strong>2–{max} 款{kind}</strong>即可开始对比，也可以直接在器材库卡片右上角点选对比按钮加入。',
    cmpQuickPresets: '快捷对比：', cmpSelectCount: '选择 2–{max} 款', cmpFull2Tip: '满 2 款即可对比',
    cmpSelected1: '已选 1 / {max}', cmpSelect1More: '再选 1 款开始对比', cmpComparing: '对比中 · {n} 款',
    cmpAddOneMore: '再加一款', cmpGreenTip: '绿标为同项更优', cmpHeadTitle: '器材对比', cmpHeadSub: '选 2 款即可对比，最多支持 {max} 款机身或镜头',
    cmpCameraMode: '机身对比', cmpLensMode: '镜头对比', cmpCompareKindAria: '对比品类', cmpOnlyDiff: '仅看差异项', cmpClear: '清空',
    cmpHotPlans: '热门方案：', cmpRemovedToast: '已移出{kind}对比', cmpFullToast: '最多支持同时对比 {max} 款{kind}，请先移出再添加',
    cmpAddedToast: '已加入对比（{n}/{max}）', cmpFullShort: '最多支持同时对比 {max} 款{kind}，可点击任一机型「更换」',
    cmpBarFull: '对比栏已满 {max} 款，可点击「更换」替换',
    // Kit card canvas
    kcFrontHeader: '摄影套装', kcBackHeader: '搭配详情', kcTotal: '套装总价', kcSnapshot: '报价快照',
    kcPlatform: '平台', kcBody: '机身', kcLens: '镜头', kcTotalCol: '套装合计',
    // Tier names
    tierIron: '铁包', tierBronze: '铜包', tierSilver: '银包', tierGold: '金包'
  },
  en: {
    docTitle: 'OpenCamera · Cameras & Lenses',
    navHome: 'Catalog', navRank: 'Price Drops', navKit: 'Kit Builder', navCompare: 'Compare',
    langLabel: 'Language', searchPh: 'Search bodies & lenses', searchAria: 'Search bodies & lenses',
    saved: 'Saved', heroTitle: 'Find your ideal kit',
    heroSubA: 'Mix and match bodies and lenses', heroComma: ', ', heroSubB: 'Track Taobao & JD.com price trends',
    startKit: 'Build a kit', cameraTab: 'Bodies', lensTab: 'Lenses',
    filterBtn: 'Filters', sortAria: 'Sort by', sortDefault: 'Recommended', sortCheap: 'Price: low to high', sortCostly: 'Price: high to low',
    sortDrop: 'Largest drop', sortNewest: 'Newest', sortOldest: 'Oldest',
    brandAria: 'Brand', mountAria: 'Mount', seriesAria: 'Series', allBrands: 'All brands', allMounts: 'All mounts',
    brandLabel: 'Brand', mountLabel: 'Mount', allSeries: 'All series', allMountShort: 'All',
    tiersBtn: 'Price tiers', eraAria: 'Release era', eraAll: 'All years', eraNew: 'Last 6 months', eraRecent: 'Since 2021',
    eraHistory: '2020 or earlier', eraEarly: '2015 or earlier', retired: 'Discontinued',
    more: 'Load more', moreCount: 'Load more ({shown} / {total})', resultCount: '{n} {kind}',
    rankTitle: 'Price Drops <small>Last 7 days</small>', savedTitle: 'Saved',
    eraTitle: 'Announced in the last 6 months · {start} to {today} (UTC+8, inclusive)',
    statusLive: 'Live prices', statusWaiting: 'Awaiting first fetch', statusNoKey: 'Missing API keys',
    statusNoId: 'No product IDs mapped', statusOff: 'Marketplaces not configured', loadFailed: 'Failed to load', retry: 'Retry',
    statusSnapshot: 'Snapshot · {date}',
    statusSnapshotTip: 'Showing read-only repository price snapshot (updated {date}). Configure .env keys and listings.json to switch to live collection.',
    srcTipNone: '{s}: no product IDs or API keys configured', srcTipNoId: '{s}: no product IDs configured',
    srcTipNoKey: '{s}: {n} products mapped, missing API keys',
    srcTipOk: '{s}: {n} products mapped, last collected {at}', srcTipNever: '{s}: {n} products mapped, not yet collected',
    noQuote: 'No quote', usedTag: 'Used', usedTitle: 'Used market reference',
    fixedLens: 'Fixed lens', mountSuffix: 'Mount', mountUnit: '{m} mount',
    dateY: '-', dateM: '-', dateD: '',
    favAdd: 'Save', favRemove: 'Remove from saved', favAdded: 'Saved to favorites', favRemoved: 'Removed from saved',
    cmpAdd: 'Add to compare', cmpAddedTip: 'Add to compare', cmpRemove: 'Remove from compare', cmpRemoveTip: 'In compare list, click to remove',
    sparkAria: '30-day trend', tierAria: 'Price tier {tier}',
    dateUnknown: 'Unconfirmed', notLaterThan: 'By {date}',
    fSeries: 'Series', fAnnounced: 'Announced', fJapanDate: 'Japan release', fKind: 'Body type',
    fBuiltLens: 'Built-in lens', fWeight: 'Weight', fSize: 'Dimensions (W × H × D)', fStatus: 'Status',
    discontinuedLabel: 'Discontinued (official JP site)', fFocal: 'Focal length', fAperture: 'Max aperture', fHighlight: 'Highlights',
    flipBack: 'Flip back', flipFront: 'Details', flipBackTitle: 'Show front', flipFrontTitle: 'Flip to read highlights',
    flipAria: '{label}: {name} {side}', frontWord: 'front', introWord: 'highlights',
    viewDetail: 'Details', viewItemAria: 'View {name} details', inspectTip: 'Drag to board or click for details',
    deltaTitle: 'vs 7 days ago', weekShort: 'Last 7 days',
    emptySaved: 'No saved gear yet', emptyMatch: 'No matching gear',
    viewOtherType: 'Show {kind}', browseAll: 'Browse all gear',
    close: 'Close',
    kitModalTitle: 'Kit Card', kitFlipAria: 'Flip to view kit details', kitBackAria: 'Flip back to kit cover',
    kitGenerating: 'Generating kit card…', share: 'Share', saveImage: 'Save image',
    kitGenFail: 'Failed to generate kit images. Close and try again.', kitFrontSide: 'front', kitBackSide: 'back',
    kitBelow: 'Under ', kitFrom: '+', kitTentative: 'Unrated',
    kitByShopMin: 'Graded by lowest same-marketplace total', kitNoGrade: 'Not graded without full quotes on one marketplace',
    kitSaveTip: ' · Saving {side}', kitShareFail: 'Could not open share menu. Save the image first.',
    kitAltSep: ', ',
    tierRangeBelow: 'Under {max}', tierRangeFrom: '{min}+', tierRangeTo: '{min} to under {max}',
    tierMarkAria: 'Tier {tier}, body {body}, lens {lens}',
    tierGuideTitle: 'Price Tiers',
    tierGuideIntro: 'Tiers use the lowest valid Taobao or JD quote. Cards with only a used reference or no quote keep a plain white border.',
    tierColLevel: 'Tier', tierColBody: 'Body', tierColLens: 'Lens',
    tierGuideFoot: 'Select a tier to filter {kind}; select again to clear.',
    filterTitle: 'Filter Gear', fmtLabel: 'Sensor format', kindLabel: 'Body type', lensTypeLabel: 'Lens type',
    tierFilterLabel: 'Price tier', maxPriceLabel: 'Max price (CNY)', unlimited: 'Any',
    reset: 'Reset', applyFilter: 'Apply filters',
    chartEmpty: 'No price history yet', chartLow: 'Low ', chartHigh: 'High ',
    loading: 'Loading…', historyFail: 'Failed to load history. Please retry.',
    offerGoSearch: 'Search', staleTag: 'Stale ', priceCompareTitle: 'Marketplace Prices <small>Final checkout price applies</small>',
    trendTitle: 'Price Trend', dayUnit: '{d} days',
    inBoardLocate: 'Locate on board', addToBoard: 'Add to board', pairLens: 'Pair with lens', pairBody: 'Pair with body',
    viewCompare: 'View compare',
    shopsTb: 'Taobao', shopsJd: 'JD.com',
    kindCamera: 'bodies', kindLens: 'lenses',
    fixedShort: 'Fixed', tierChip: 'Tier {t}',
    uRange: 'Deal range {low} – {high} · midpoint', uMedian: 'Median of {n} active listings',
    uDomestic: 'China market · collected {date}', uJpMin: 'Lowest listing in Japan · {yen} JPY',
    uSalesMedian: 'Median of {n} sales in the last year · €{eur}', uLatestSale: ' · latest {date}',
    uOverseasPre: 'Overseas market · collected {date} · ', ecbRate: 'ECB rate {date}',
    kitNameJoin: ' + ',
    stAddGear: 'Add gear', stCollapseGear: 'Collapse gear panel', stCloseShelf: 'Close gear panel',
    stSelectBrandAria: 'Brand', stSelectSeriesAria: 'Series', stBoard: 'Kit Board', stCanvasAria: 'Kit canvas',
    stUndo: 'Undo', stRedo: 'Redo', stArrange: 'Auto arrange', stZoomOut: 'Zoom out', stZoomIn: 'Zoom in',
    stFit: 'Fit to board', stResetZoom: 'Reset to 100%',
    stLocate: 'Locate ', stAdd: 'Add ', stNoMatch: 'No matching gear',
    stCount: '{nodes} items · {links} pairs', stKitTotal: 'Kit total',
    stConnectHint: 'Connect a body and lens to see kit prices', stCurrentPair: 'Current pair · {hint}',
    stSwitchPairAria: 'Switch pair', stMakeKit: 'Create kit card', stUnlink: 'Unlink current connection',
    stPickCompat: 'Pick a compatible {kind} · Click empty space to cancel', stDragHint: 'Drag nodes · Connect same-color ports to pair',
    stStartHint: 'Add a body or lens from the gear panel', stRemove: 'Remove {name}', stPortAria: 'Connect {name}', stPortTitle: 'Click or drag to connect',
    stNeedBodyLens: 'Please choose one camera body and one lens', stIncompatible: 'Mount or sensor format mismatch',
    cmpGroupPrice: 'Prices & Market', cmpGroupCore: 'Key Specs', cmpGroupSize: 'Size & Release', cmpGroupRelease: 'Release & Highlights',
    cmpLabelPrice: 'Reference price', cmpLabelTb: 'Taobao price', cmpLabelJd: 'JD.com price', cmpLabelUsed: 'Used reference',
    cmpLabelChange: '7-day change', cmpLabelTier: 'Price tier', cmpLabelBrand: 'Brand / Series', cmpLabelMount: 'Mount',
    cmpLabelFormatCam: 'Sensor format', cmpLabelFormatLens: 'Image circle', cmpLabelMp: 'Resolution', cmpLabelKind: 'Body type',
    cmpLabelLens: 'Built-in lens', cmpLabelWeight: 'Weight', cmpLabelSize: 'Dimensions (W×H×D)', cmpLabelAnnounced: 'Announced',
    cmpLabelSaleDate: 'Japan release', cmpLabelStatus: 'Status', cmpLabelSpec: 'Lens type', cmpLabelFocal: 'Focal length',
    cmpLabelAperture: 'Max aperture', cmpLabelHighlight: 'Highlights',
    cmpBadgeMin: 'Lowest', cmpBadgeLower: 'Lower', cmpBadgeBiggerFmt: 'Larger format', cmpBadgeHigher: 'Higher',
    cmpBadgeLightest: 'Lightest', cmpBadgeCompact: 'Smallest', cmpBadgeNewest: 'Newest', cmpBadgeWiderAp: 'Wider aperture',
    cmpUnrated: 'Unrated', cmpSwappable: 'Interchangeable lens', cmpRetired: 'Discontinued', cmpNotMarkedRetired: 'Not marked discontinued',
    cmpOnSale: 'In production / unmarked', cmpMpUnit: '{n} MP',
    cmpPreset1: 'Full-frame Big Four', cmpPreset2: 'High-MP Flagships', cmpPreset3: 'Popular APS-C', cmpPreset4: 'Sony RX100 & ZV compacts',
    cmpLensPreset1: 'Four 24-70mm F2.8 zooms', cmpLensPreset2: 'Four 50mm F1.8 primes', cmpLensPreset3: 'Canon RF-S trio', cmpLensPreset4: '3rd-party manual primes for RF',
    cmpReplaceSlot: 'Replace slot {n} (current: {name})', cmpAddKindToCompare: 'Add {kind} to compare ({count}/{max})',
    cmpSearchPickerPh: 'Search brand, model, mount or focal length…', cmpByBrandAria: 'Filter by brand', cmpBySeriesAria: 'Filter by series', cmpByMountAria: 'Filter by mount',
    cmpMatchCount: '{n} matching {kind}', cmpChosen: 'Selected', cmpChoose: 'Select', cmpNoMatch: 'No matching gear found',
    cmpFirst80: 'Showing first 80 items. Use keywords or brand/mount filters to narrow down.',
    cmpPickFirst: 'Choose first {kind}', cmpPickAnother: 'Pick 1 more to compare', cmpRangeTip: 'Compare 2–{max} items',
    cmpReplaceBtn: 'Change', cmpGoKit: 'Pair in kit', cmpTableAria: '{kind} spec comparison', cmpNoDiff: 'No differences for the selected items under this filter',
    cmpEmptyGuide: 'Pick <strong>2–{max} {kind}</strong> to compare, or click the compare button on any catalog card.',
    cmpQuickPresets: 'Quick compare: ', cmpSelectCount: 'Pick 2–{max}', cmpFull2Tip: 'Compare from 2 items',
    cmpSelected1: 'Selected 1 / {max}', cmpSelect1More: 'Pick 1 more to start', cmpComparing: 'Comparing {n}',
    cmpAddOneMore: 'Add one more', cmpGreenTip: 'Green badges mark best values', cmpHeadTitle: 'Compare Gear', cmpHeadSub: 'Compare from 2 up to {max} bodies or lenses',
    cmpCameraMode: 'Bodies', cmpLensMode: 'Lenses', cmpCompareKindAria: 'Comparison category', cmpOnlyDiff: 'Differences only', cmpClear: 'Clear',
    cmpHotPlans: 'Popular: ', cmpRemovedToast: 'Removed from {kind} compare', cmpFullToast: 'You can compare up to {max} {kind}. Remove one first.',
    cmpAddedToast: 'Added to compare ({n}/{max})', cmpFullShort: 'Up to {max} {kind} in compare. Use "Change" on a card to replace one.',
    cmpBarFull: 'Compare list is full ({max}). Click "Change" to replace an item.',
    kcFrontHeader: 'Camera Kit', kcBackHeader: 'Kit Details', kcTotal: 'Kit Total', kcSnapshot: 'Quote snapshot',
    kcPlatform: 'Shop', kcBody: 'Body', kcLens: 'Lens', kcTotalCol: 'Total',
    tierIron: 'Iron', tierBronze: 'Bronze', tierSilver: 'Silver', tierGold: 'Gold'
  },
  ja: {
    docTitle: 'OpenCamera · カメラとレンズ選び',
    navHome: '機材一覧', navRank: '値下がりランキング', navKit: '組み合わせ室', navCompare: '比較',
    langLabel: '言語', searchPh: 'ボディ・レンズを検索', searchAria: 'ボディ・レンズを検索',
    saved: 'お気に入り', heroTitle: '理想の組み合わせを見つけよう',
    heroSubA: 'ボディとレンズを自由に組み合わせ', heroComma: '、', heroSubB: 'タオバオ・京東の価格推移をチェック',
    startKit: '組み合わせを始める', cameraTab: 'ボディ', lensTab: 'レンズ',
    filterBtn: '絞り込み', sortAria: '並び替え', sortDefault: 'おすすめ順', sortCheap: '価格が安い順', sortCostly: '価格が高い順',
    sortDrop: '値下げ幅順', sortNewest: '新しい順', sortOldest: '古い順',
    brandAria: 'ブランド', mountAria: 'マウント', seriesAria: 'シリーズ', allBrands: 'すべてのブランド', allMounts: 'すべてのマウント',
    brandLabel: 'ブランド', mountLabel: 'マウント', allSeries: 'すべてのシリーズ', allMountShort: 'すべて',
    tiersBtn: '価格帯ランク', eraAria: '発売年代', eraAll: 'すべての年代', eraNew: '直近6か月', eraRecent: '2021年以降',
    eraHistory: '2020年以前', eraEarly: '2015年以前', retired: '生産終了確認済み',
    more: 'もっと見る', moreCount: 'もっと見る（{shown} / {total}）', resultCount: '{n} 件の{kind}',
    rankTitle: '値下がりランキング <small>過去7日間</small>', savedTitle: 'お気に入り',
    eraTitle: '直近6か月に発表 · {start}〜{today}（北京時間・両端含む）',
    statusLive: 'リアルタイム取得', statusWaiting: '初回取得待ち', statusNoKey: 'APIキー未設定',
    statusNoId: '商品ID未設定', statusOff: '販売サイト未設定', loadFailed: '読み込み失敗', retry: '再読み込み',
    statusSnapshot: '価格スナップショット · {date}',
    statusSnapshotTip: 'リポジトリの読み取り専用価格スナップショット（{date} 更新）を表示中。.env と listings.json を設定するとリアルタイム取得に切り替わります',
    srcTipNone: '{s}：商品IDとAPIキーが未設定', srcTipNoId: '{s}：商品IDが未設定',
    srcTipNoKey: '{s}：{n} 件の商品を設定済み、APIキーがありません',
    srcTipOk: '{s}：{n} 件を設定、最終取得 {at}', srcTipNever: '{s}：{n} 件を設定、まだ取得できていません',
    noQuote: '価格情報なし', usedTag: '中古', usedTitle: '中古市場の参考価格',
    fixedLens: 'レンズ固定', mountSuffix: 'マウント', mountUnit: '{m}マウント',
    dateY: '年', dateM: '月', dateD: '日',
    favAdd: 'お気に入りに追加', favRemove: 'お気に入りから削除', favAdded: 'お気に入りに追加しました', favRemoved: 'お気に入りから削除しました',
    cmpAdd: '比較に追加', cmpAddedTip: '比較リストに追加', cmpRemove: '比較から外す', cmpRemoveTip: '比較リストに追加済み・クリックで削除',
    sparkAria: '30日間の推移', tierAria: '価格帯ランク {tier}',
    dateUnknown: '未確認', notLaterThan: '{date} 以前',
    fSeries: 'シリーズ', fAnnounced: '発表日', fJapanDate: '日本発売日', fKind: 'ボディタイプ',
    fBuiltLens: '内蔵レンズ', fWeight: '重量', fSize: '寸法（幅 × 高さ × 奥行）', fStatus: '生産状況',
    discontinuedLabel: '生産終了（日本公式サイト）', fFocal: '焦点距離', fAperture: '最大絞り', fHighlight: '主な特徴',
    flipBack: '表へ戻す', flipFront: 'めくる', flipBackTitle: '表面に戻す', flipFrontTitle: 'めくって特徴を見る',
    flipAria: '{label}：{name} の{side}', frontWord: '表面', introWord: '特徴',
    viewDetail: '詳細を見る', viewItemAria: '{name} の詳細を見る', inspectTip: 'ボードへドラッグするかクリックで詳細表示',
    deltaTitle: '7日前と比較', weekShort: '過去7日間',
    emptySaved: 'お気に入りの機材はまだありません', emptyMatch: '条件に一致する機材がありません',
    viewOtherType: '{kind}を表示', browseAll: 'すべての機材を見る',
    close: '閉じる',
    kitModalTitle: 'セットカード', kitFlipAria: 'めくってセット詳細を見る', kitBackAria: 'セットカードの表面に戻す',
    kitGenerating: 'セットカードを生成中…', share: '共有', saveImage: '画像を保存',
    kitGenFail: 'セット画像の生成に失敗しました。閉じて再試行してください。', kitFrontSide: '表面', kitBackSide: '裏面',
    kitBelow: '', kitFrom: ' 以上', kitTentative: '判定不可',
    kitByShopMin: '同一サイトの最低合計額で判定', kitNoGrade: '同一サイトで有効な見積もりが揃わないため未判定',
    kitSaveTip: ' · {side}を保存します', kitShareFail: '共有メニューを開けません。先に画像を保存してください。',
    kitAltSep: '、',
    tierRangeBelow: '{max} 未満', tierRangeFrom: '{min} 以上', tierRangeTo: '{min} 以上 {max} 未満',
    tierMarkAria: 'ランク {tier}、ボディ {body}、レンズ {lens}',
    tierGuideTitle: '価格帯ランク',
    tierGuideIntro: 'タオバオ・京東の最低有効価格で判定します。中古参考価格のみ、または価格がないカードは白枠のままです。',
    tierColLevel: 'ランク', tierColBody: 'ボディ', tierColLens: 'レンズ',
    tierGuideFoot: 'タップすると{kind}を絞り込みます。もう一度タップで解除します。',
    filterTitle: '機材の絞り込み', fmtLabel: 'センサーサイズ', kindLabel: 'ボディタイプ', lensTypeLabel: 'レンズタイプ',
    tierFilterLabel: '価格帯ランク', maxPriceLabel: '最高価格（人民元）', unlimited: '指定なし',
    reset: 'リセット', applyFilter: '適用',
    chartEmpty: '価格履歴がありません', chartLow: '最安値 ', chartHigh: '最高値 ',
    loading: '読み込み中…', historyFail: '履歴の取得に失敗しました。再試行してください',
    offerGoSearch: '検索する', staleTag: '期限切れ ', priceCompareTitle: 'サイト別価格 <small>実際の決済額が優先されます</small>',
    trendTitle: '価格推移', dayUnit: '{d} 日間',
    inBoardLocate: 'ボード上で表示', addToBoard: 'ボードに追加', pairLens: 'レンズを組み合わせ', pairBody: 'ボディを組み合わせ',
    viewCompare: '比較を見る',
    shopsTb: 'タオバオ', shopsJd: '京東',
    kindCamera: 'ボディ', kindLens: 'レンズ',
    fixedShort: '固定', tierChip: 'ランク {t}',
    uRange: '取引帯 {low}〜{high} · 中央値', uMedian: '出品中の中央値 · {n}件',
    uDomestic: '中国国内市場 · {date} 取得', uJpMin: '日本最低出品価格 · {yen}円',
    uSalesMedian: '過去1年間 {n}件の成約中央値 · €{eur}', uLatestSale: ' · 最近の取引 {date}',
    uOverseasPre: '海外市場 · {date} 取得 · ', ecbRate: 'ECB為替レート {date}',
    kitNameJoin: ' ＋ ',
    stAddGear: '機材を追加', stCollapseGear: '機材パネルを閉じる', stCloseShelf: '機材パネルを閉じる',
    stSelectBrandAria: 'ブランド', stSelectSeriesAria: 'シリーズ', stBoard: '組み合わせボード', stCanvasAria: '機材ボード',
    stUndo: '元に戻す', stRedo: 'やり直す', stArrange: '自動整列', stZoomOut: '縮小', stZoomIn: '拡大',
    stFit: 'ボードに合わせる', stResetZoom: '100%に戻す',
    stLocate: '表示 ', stAdd: '追加 ', stNoMatch: '一致する機材がありません',
    stCount: '{nodes} 件の機材 · {links} 組のペア', stKitTotal: 'セット合計',
    stConnectHint: 'ボディとレンズをつなぐとセット価格を表示します', stCurrentPair: '現在のペア · {hint}',
    stSwitchPairAria: 'ペアを切り替え', stMakeKit: 'セットカードを作成', stUnlink: '現在の線を解除',
    stPickCompat: '互換性のある{kind}を選択 · 空白をクリックでキャンセル', stDragHint: 'ノードをドラッグ · 同色の端子同士で接続',
    stStartHint: '機材パネルからボディかレンズを追加してください', stRemove: '{name} を削除', stPortAria: '{name} を接続', stPortTitle: 'クリックまたはドラッグで接続',
    stNeedBodyLens: 'ボディ1台とレンズ1本を選んでください', stIncompatible: 'マウントまたはセンサーサイズが一致しません',
    cmpGroupPrice: '価格と相場', cmpGroupCore: '主要スペック', cmpGroupSize: 'サイズと発売情報', cmpGroupRelease: '発売と特徴',
    cmpLabelPrice: '参考価格', cmpLabelTb: 'タオバオ価格', cmpLabelJd: '京東価格', cmpLabelUsed: '中古参考価格',
    cmpLabelChange: '7日間の推移', cmpLabelTier: '価格帯ランク', cmpLabelBrand: 'ブランド / シリーズ', cmpLabelMount: 'マウント',
    cmpLabelFormatCam: 'センサーサイズ', cmpLabelFormatLens: '像フィールドサイズ', cmpLabelMp: '有効画素数', cmpLabelKind: 'ボディタイプ',
    cmpLabelLens: '内蔵レンズ', cmpLabelWeight: '重量', cmpLabelSize: '寸法（幅×高さ×奥行）', cmpLabelAnnounced: '発表日',
    cmpLabelSaleDate: '日本発売日', cmpLabelStatus: '生産状況', cmpLabelSpec: 'レンズタイプ', cmpLabelFocal: '焦点距離',
    cmpLabelAperture: '最大絞り', cmpLabelHighlight: '主な特徴',
    cmpBadgeMin: '最安値', cmpBadgeLower: '低め', cmpBadgeBiggerFmt: 'より大きい', cmpBadgeHigher: '高い',
    cmpBadgeLightest: '最軽量', cmpBadgeCompact: '最コンパクト', cmpBadgeNewest: '最新', cmpBadgeWiderAp: '明るい',
    cmpUnrated: '未定', cmpSwappable: 'レンズ交換式', cmpRetired: '生産終了', cmpNotMarkedRetired: '生産終了未確認',
    cmpOnSale: '生産中 / 未確認', cmpMpUnit: '{n}万画素',
    cmpPreset1: '主流フルサイズ4機種', cmpPreset2: '高画素フラッグシップ', cmpPreset3: '人気 APS-C モデル', cmpPreset4: 'ソニー サイバーショット & ZV',
    cmpLensPreset1: '4社の 24-70mm F2.8', cmpLensPreset2: '4社の 50mm F1.8', cmpLensPreset3: 'キヤノン RF-S 3本', cmpLensPreset4: 'RF用サードパーティ単焦点',
    cmpReplaceSlot: 'スロット {n} を変更（現在：{name}）', cmpAddKindToCompare: '{kind}を比較に追加（{count}/{max}）',
    cmpSearchPickerPh: 'ブランド・型番・マウント・焦点距離で検索…', cmpByBrandAria: 'ブランドで絞り込み', cmpBySeriesAria: 'シリーズで絞り込み', cmpByMountAria: 'マウントで絞り込み',
    cmpMatchCount: '{n} 件の{kind}が一致', cmpChosen: '選択済み', cmpChoose: '選択', cmpNoMatch: '一致する機材が見つかりません',
    cmpFirst80: '上位80件のみ表示しています。キーワードやブランド・マウント絞り込みをご利用ください。',
    cmpPickFirst: '1件目の{kind}を選択', cmpPickAnother: 'あと1件選べば比較できます', cmpRangeTip: '{max}件まで比較可能',
    cmpReplaceBtn: '変更', cmpGoKit: '組み合わせへ', cmpTableAria: '{kind}スペック比較表', cmpNoDiff: 'この条件では選択した機種の差異はありません',
    cmpEmptyGuide: '<strong>2〜{max}件の{kind}</strong>を選ぶと比較できます。機材一覧カード右上の比較ボタンからも追加できます。',
    cmpQuickPresets: 'クイック比較：', cmpSelectCount: '2〜{max}件を選択', cmpFull2Tip: '2件から比較可能',
    cmpSelected1: '選択中 1 / {max}', cmpSelect1More: 'あと1件選んで比較開始', cmpComparing: '比較中 · {n}件',
    cmpAddOneMore: 'もう1件追加', cmpGreenTip: '緑のバッジは各項目の優良値', cmpHeadTitle: '機材比較', cmpHeadSub: '2件から最大 {max} 件のボディ・レンズを比較',
    cmpCameraMode: 'ボディ比較', cmpLensMode: 'レンズ比較', cmpCompareKindAria: '比較カテゴリー', cmpOnlyDiff: '差異のみ表示', cmpClear: 'クリア',
    cmpHotPlans: '人気プラン：', cmpRemovedToast: '{kind}の比較から外しました', cmpFullToast: '同時に比較できるのは {max} 件の{kind}までです。先に削除してください。',
    cmpAddedToast: '比較に追加しました（{n}/{max}）', cmpFullShort: '{kind}は最大 {max} 件までです。「変更」で入れ替えできます。',
    cmpBarFull: '比較リストが満杯です（{max}件）。「変更」で入れ替えてください。',
    kcFrontHeader: 'カメラセット', kcBackHeader: 'セット詳細', kcTotal: 'セット合計', kcSnapshot: '価格スナップショット',
    kcPlatform: 'サイト', kcBody: 'ボディ', kcLens: 'レンズ', kcTotalCol: '合計',
    tierIron: '鉄', tierBronze: '銅', tierSilver: '銀', tierGold: '金'
  },
  ko: {
    docTitle: 'OpenCamera · 카머라와 렌즈 선택',
    navHome: '기기 목록', navRank: '가격 하락순', navKit: '조합실', navCompare: '비교',
    langLabel: '언어', searchPh: '바디·렌즈 검색', searchAria: '바디·렌즈 검색',
    saved: '찜한 제품', heroTitle: '나만의 이상적인 조합 찾기',
    heroSubA: '바디와 렌즈를 자유롭게 조합하고', heroComma: ', ', heroSubB: '타오바오·징둥 가격 추이를 확인하세요',
    startKit: '조합 시작하기', cameraTab: '바디', lensTab: '렌즈',
    filterBtn: '필터', sortAria: '정렬', sortDefault: '추천순', sortCheap: '낮은 가격순', sortCostly: '높은 가격순',
    sortDrop: '하락폭 큰 순', sortNewest: '최신 출시순', sortOldest: '오래된 순',
    brandAria: '브랜드', mountAria: '마운트', seriesAria: '시리즈', allBrands: '모든 브랜드', allMounts: '모든 마운트',
    brandLabel: '브랜드', mountLabel: '마운트', allSeries: '모든 시리즈', allMountShort: '전체',
    tiersBtn: '가격 등급', eraAria: '출시 연대', eraAll: '전체 연대', eraNew: '최근 6개월', eraRecent: '2021년부터',
    eraHistory: '2020년 이전', eraEarly: '2015년 이전', retired: '단종 확인됨',
    more: '더 보기', moreCount: '더 보기（{shown} / {total}）', resultCount: '{kind} {n}개',
    rankTitle: '가격 하락순 <small>최근 7일</small>', savedTitle: '찜한 제품',
    eraTitle: '최근 6개월 공식 발표 · {start}~{today}（베이징 시간 기준, 양끝 포함）',
    statusLive: '실시간 수집', statusWaiting: '첫 수집 대기 중', statusNoKey: 'API 키 없음',
    statusNoId: '상품 ID 미설정', statusOff: '마켓 미설정', loadFailed: '불러오기 실패', retry: '다시 시도',
    statusSnapshot: '가격 스냅샷 · {date}',
    statusSnapshotTip: '저장소의 읽기 전용 가격 스냅샷({date} 업데이트)을 표시 중입니다. .env 키와 listings.json을 설정하면 실시간 수집으로 전환됩니다.',
    srcTipNone: '{s}：상품 ID와 API 키가 모두 설정되지 않음', srcTipNoId: '{s}：상품 ID가 설정되지 않음',
    srcTipNoKey: '{s}：상품 {n}개 매핑됨, API 키 없음',
    srcTipOk: '{s}：상품 {n}개 매핑, 최근 수집 {at}', srcTipNever: '{s}：상품 {n}개 매핑, 아직 수집되지 않음',
    noQuote: '가격 정보 없음', usedTag: '중고', usedTitle: '중고 시장 참고 가격',
    fixedLens: '고정 렌즈', mountSuffix: '마운트', mountUnit: '{m} 마운트',
    dateY: '년 ', dateM: '월 ', dateD: '일',
    favAdd: '찜하기', favRemove: '찜 해제', favAdded: '찜 목록에 추가했습니다', favRemoved: '찜 목록에서 해제했습니다',
    cmpAdd: '비교에 추가', cmpAddedTip: '비교에 추가', cmpRemove: '비교에서 제거', cmpRemoveTip: '비교에 추가됨, 클릭하여 제거',
    sparkAria: '30일 추이', tierAria: '가격 등급 {tier}',
    dateUnknown: '미확인', notLaterThan: '{date} 이전',
    fSeries: '시리즈', fAnnounced: '발표일', fJapanDate: '일본 출시일', fKind: '바디 유형',
    fBuiltLens: '내장 렌즈', fWeight: '무게', fSize: '크기（가로 × 세로 × 두께）', fStatus: '생산 상태',
    discontinuedLabel: '단종（일본 공식 사이트）', fFocal: '초점 거리', fAperture: '최대 조리개', fHighlight: '주요 특징',
    flipBack: '뒤로', flipFront: '뒤집기', flipBackTitle: '앞면으로 돌아가기', flipFrontTitle: '뒤집어서 소개 보기',
    flipAria: '{label}：{name} {side}', frontWord: '앞면', introWord: '소개',
    viewDetail: '자세히 보기', viewItemAria: '{name} 자세히 보기', inspectTip: '보드로 끌어오거나 클릭하여 상세 보기',
    deltaTitle: '7일 전 대비', weekShort: '최근 7일',
    emptySaved: '아직 찜한 기기가 없습니다', emptyMatch: '일치하는 기기가 없습니다',
    viewOtherType: '{kind} 보기', browseAll: '전체 기기 보기',
    close: '닫기',
    kitModalTitle: '세트 카드', kitFlipAria: '뒤집어 조합 상세 보기', kitBackAria: '세트 카드 앞면으로 돌아가기',
    kitGenerating: '세트 카드를 만드는 중…', share: '공유', saveImage: '이미지 저장',
    kitGenFail: '세트 이미지 생성에 실패했습니다. 닫은 후 다시 시도하세요.', kitFrontSide: '앞면', kitBackSide: '뒷면',
    kitBelow: '', kitFrom: ' 이상', kitTentative: '등급 미정',
    kitByShopMin: '동일 마켓의 최저 합계 기준', kitNoGrade: '한 마켓의 유효 견적이 부족해 등급 미정',
    kitSaveTip: ' · {side} 저장됨', kitShareFail: '공유 메뉴를 열 수 없습니다. 먼저 이미지를 저장하세요.',
    kitAltSep: ', ',
    tierRangeBelow: '{max} 미만', tierRangeFrom: '{min} 이상', tierRangeTo: '{min} 이상 {max} 미만',
    tierMarkAria: '{tier} 등급, 바디 {body}, 렌즈 {lens}',
    tierGuideTitle: '가격 등급',
    tierGuideIntro: '타오바오·징둥 최저 유효 견적으로 등급을 정합니다. 중고 참고 가격만 있거나 가격이 없는 카드는 흰 테두리를 유지합니다.',
    tierColLevel: '등급', tierColBody: '바디', tierColLens: '렌즈',
    tierGuideFoot: '등급을 눌러 {kind}을(를) 필터링합니다. 다시 누르면 취소할 수 있습니다.',
    filterTitle: '기기 필터', fmtLabel: '센서 크기', kindLabel: '바디 유형', lensTypeLabel: '렌즈 유형',
    tierFilterLabel: '가격 등급', maxPriceLabel: '최고 가격（위안）', unlimited: '제한 없음',
    reset: '초기화', applyFilter: '필터 적용',
    chartEmpty: '가격 기록이 없습니다', chartLow: '최저 ', chartHigh: '최고 ',
    loading: '불러오는 중…', historyFail: '가격 이력을 불러오지 못했습니다. 다시 시도하세요',
    offerGoSearch: '검색', staleTag: '만료됨 ', priceCompareTitle: '마켓 가격 비교 <small>실제 결제가 기준</small>',
    trendTitle: '가격 추이', dayUnit: '{d}일',
    inBoardLocate: '보드에서 찾기', addToBoard: '보드에 추가', pairLens: '렌즈와 조합', pairBody: '바디와 조합',
    viewCompare: '비교 보기',
    shopsTb: '타오바오', shopsJd: '징둥',
    kindCamera: '바디', kindLens: '렌즈',
    fixedShort: '고정', tierChip: '{t} 등급',
    uRange: '거래 범위 {low} – {high} · 중간값', uMedian: '판매 매물 중앙값 · {n}건',
    uDomestic: '중국 시장 · {date} 수집', uJpMin: '일본 최저 매물 · {yen}엔',
    uSalesMedian: '최근 1년 {n}건 거래 중앙값 · €{eur}', uLatestSale: ' · 최근 거래 {date}',
    uOverseasPre: '해외 시장 · {date} 수집 · ', ecbRate: 'ECB 환율 {date}',
    kitNameJoin: ' + ',
    stAddGear: '기기 추가', stCollapseGear: '기기 패널 접기', stCloseShelf: '기기 패널 닫기',
    stSelectBrandAria: '브랜드', stSelectSeriesAria: '시리즈', stBoard: '조합 보드', stCanvasAria: '기기 보드',
    stUndo: '되돌리기', stRedo: '다시 실행', stArrange: '자동 정렬', stZoomOut: '축소', stZoomIn: '확대',
    stFit: '보드에 맞추기', stResetZoom: '100%로 복원',
    stLocate: '위치 보기 ', stAdd: '추가 ', stNoMatch: '일치하는 기기가 없습니다',
    stCount: '기기 {nodes}개 · 조합 {links}개', stKitTotal: '세트 합계',
    stConnectHint: '바디와 렌즈를 연결하면 세트 가격을 볼 수 있습니다', stCurrentPair: '현재 조합 · {hint}',
    stSwitchPairAria: '조합 전환', stMakeKit: '세트 카드 만들기', stUnlink: '현재 연결 끊기',
    stPickCompat: '호환되는 {kind} 선택 · 빈 곳을 클릭하면 취소', stDragHint: '노드를 드래그하거나 같은 색의 연결점을 연결해 조합',
    stStartHint: '기기 패널에서 바디 또는 렌즈를 추가하세요', stRemove: '{name} 제거', stPortAria: '{name} 연결', stPortTitle: '클릭하거나 드래그하여 연결',
    stNeedBodyLens: '바디 1개와 렌즈 1개를 선택하세요', stIncompatible: '마운트 또는 센서 크기가 맞지 않습니다',
    cmpGroupPrice: '가격 및 시세', cmpGroupCore: '핵심 사양', cmpGroupSize: '크기 및 출시', cmpGroupRelease: '출시 및 특징',
    cmpLabelPrice: '참고 가격', cmpLabelTb: '타오바오 가격', cmpLabelJd: '징둥 가격', cmpLabelUsed: '중고 참고 가격',
    cmpLabelChange: '7일 변동', cmpLabelTier: '가격 등급', cmpLabelBrand: '브랜드 / 시리즈', cmpLabelMount: '마운트',
    cmpLabelFormatCam: '센서 크기', cmpLabelFormatLens: '상경 크기', cmpLabelMp: '유효 화소', cmpLabelKind: '바디 유형',
    cmpLabelLens: '내장 렌즈', cmpLabelWeight: '무게', cmpLabelSize: '크기（가로×세로×두께）', cmpLabelAnnounced: '발표일',
    cmpLabelSaleDate: '일본 출시일', cmpLabelStatus: '생산 상태', cmpLabelSpec: '렌즈 유형', cmpLabelFocal: '초점 거리',
    cmpLabelAperture: '최대 조리개', cmpLabelHighlight: '주요 특징',
    cmpBadgeMin: '최저', cmpBadgeLower: '더 낮음', cmpBadgeBiggerFmt: '더 큰 센서', cmpBadgeHigher: '높음',
    cmpBadgeLightest: '최경량', cmpBadgeCompact: '최소형', cmpBadgeNewest: '최신', cmpBadgeWiderAp: '더 밝음',
    cmpUnrated: '등급 없음', cmpSwappable: '렌즈 교환식', cmpRetired: '단종됨', cmpNotMarkedRetired: '단종 미표시',
    cmpOnSale: '판매 중 / 미표시', cmpMpUnit: '{n}만 화소',
    cmpPreset1: '주요 풀프레임 4종', cmpPreset2: '고화소 플래그십', cmpPreset3: '인기 APS-C 비교', cmpPreset4: '소니 RX100 & ZV 컴팩트',
    cmpLensPreset1: '4사 24-70mm F2.8 비교', cmpLensPreset2: '4사 50mm F1.8 비교', cmpLensPreset3: '캐논 RF-S 3종', cmpLensPreset4: 'RF 서드파티 수동 단초점',
    cmpReplaceSlot: '슬롯 {n} 교체（현재：{name}）', cmpAddKindToCompare: '{kind} 비교에 추가（{count}/{max}）',
    cmpSearchPickerPh: '브랜드, 모델, 마운트, 초점 거리 검색…', cmpByBrandAria: '브랜드별 필터', cmpBySeriesAria: '시리즈별 필터', cmpByMountAria: '마운트별 필터',
    cmpMatchCount: '{kind} {n}개 일치', cmpChosen: '선택됨', cmpChoose: '선택', cmpNoMatch: '일치하는 기기를 찾을 수 없습니다',
    cmpFirst80: '상위 80개만 표시합니다. 검색어나 브랜드/마운트 필터로 범위를 좁혀 보세요.',
    cmpPickFirst: '첫 번째 {kind} 선택', cmpPickAnother: '1개만 더 고르면 비교 가능', cmpRangeTip: '2–{max}개 비교 가능',
    cmpReplaceBtn: '변경', cmpGoKit: '조합으로 가기', cmpTableAria: '{kind} 사양 비교표', cmpNoDiff: '이 필터에서는 선택한 기종 간 차이가 없습니다',
    cmpEmptyGuide: '<strong>{kind} 2–{max}개</strong>를 고르면 비교를 시작할 수 있습니다. 기기 목록 카드 오른쪽 위 비교 버튼으로도 추가할 수 있습니다.',
    cmpQuickPresets: '빠른 비교: ', cmpSelectCount: '2–{max}개 선택', cmpFull2Tip: '2개부터 비교 가능',
    cmpSelected1: '선택됨 1 / {max}', cmpSelect1More: '1개 더 골라 비교 시작', cmpComparing: '비교 중 · {n}개',
    cmpAddOneMore: '하나 더 추가', cmpGreenTip: '초록 배지는 항목별 우수 값', cmpHeadTitle: '기기 비교', cmpHeadSub: '2개부터 최대 {max}개의 바디·렌즈 비교',
    cmpCameraMode: '바디 비교', cmpLensMode: '렌즈 비교', cmpCompareKindAria: '비교 분류', cmpOnlyDiff: '차이만 보기', cmpClear: '비우기',
    cmpHotPlans: '인기 조합: ', cmpRemovedToast: '{kind} 비교에서 제거했습니다', cmpFullToast: '{kind}은(는) 최대 {max}개까지 비교할 수 있습니다. 먼저 하나를 제거하세요.',
    cmpAddedToast: '비교에 추가했습니다（{n}/{max}）', cmpFullShort: '{kind}은(는) 최대 {max}개까지입니다. 「변경」으로 바꿀 수 있습니다.',
    cmpBarFull: '비교 목록이 가득 찼습니다（{max}개）. 「변경」으로 교체하세요.',
    kcFrontHeader: '카머라 세트', kcBackHeader: '조합 상세', kcTotal: '세트 총가격', kcSnapshot: '가격 스냅숏',
    kcPlatform: '마켓', kcBody: '바디', kcLens: '렌즈', kcTotalCol: '합계',
    tierIron: '아이언', tierBronze: '브론즈', tierSilver: '실버', tierGold: '골드'
  }
}

// Display mappings for catalog fields (internal values stay unchanged for filtering and pairing).
const BRAND_EN = {
  '索尼': 'Sony', '佳能': 'Canon', '尼康': 'Nikon', '富士': 'Fujifilm', '松下': 'Panasonic',
  '奥之心': 'OM SYSTEM', '徕卡': 'Leica', '哈苏': 'Hasselblad', '理光': 'RICOH', '奥林巴斯': 'Olympus',
  '适马': 'Sigma', '唯卓仕': 'VILTROX', '永诺': 'YONGNUO', '老蛙': 'LAOWA', '铭匠': 'TTArtisan',
  '七工匠': '7Artisans', '思锐': 'SIRUI', '美科': 'MEIKE', '中一光学': 'ZHONGYI', '星曜': 'Brightin Star',
  '岩石星': 'AstrHori'
}
const FORMAT_MAP = {
  '全画幅': ['全画幅', 'Full frame', 'フルサイズ', '풀프레임'],
  '中画幅': ['中画幅', 'Medium format', '中判', '중형 포맷'],
  '1英寸': ['1英寸', '1-inch', '1型', '1인치']
}
const KIND_MAP = {
  '无反': ['无反', 'Mirrorless', 'ミラーレス', '미러리스'],
  '单反': ['单反', 'DSLR', '一眼レフ', 'DSLR'],
  '旁轴': ['旁轴', 'Rangefinder', 'レンジファインダー', '레인지파인더'],
  '卡片机': ['卡片机', 'Compact', 'コンパクトデジカメ', '콤팩트']
}
const DIGIT_MAP = {
  '单位数': ['单位数', 'Single-digit', '1桁', '1자리'],
  '两位数': ['两位数', 'Two-digit', '2桁', '2자리'],
  '三位数': ['三位数', 'Three-digit', '3桁', '3자리'],
  '四位数': ['四位数', 'Four-digit', '4桁', '4자리']
}

let current = 'zh'
try {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (LANGS.includes(saved)) current = saved
} catch {}

const listeners = new Set()

export function getLang() {
  return current
}

export function langIndex() {
  return LANGS.indexOf(current)
}

export function t(key, vars) {
  let text = dict[current][key] ?? dict.zh[key] ?? key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) text = text.replaceAll('{' + k + '}', String(v))
  }
  return text
}

export function brandName(brand) {
  return current === 'zh' ? brand : (BRAND_EN[brand] ?? brand)
}

export function seriesName(series) {
  if (!series || current === 'zh') return series
  for (const [zh, vals] of Object.entries(DIGIT_MAP)) {
    if (series.includes(zh)) return series.replace(zh, vals[langIndex()])
  }
  return series
}

export function formatName(format) {
  return FORMAT_MAP[format]?.[langIndex()] ?? format
}

export function kindName(kind) {
  return KIND_MAP[kind]?.[langIndex()] ?? kind ?? ''
}

export function specName(spec, camera = false) {
  if (camera) {
    const m = /^(\d+(?:\.\d+)?)万像素$/.exec(spec || '')
    if (m) {
      const n = Number(m[1])
      if (current === 'en') return Number((n / 100).toFixed(2)) + ' MP'
      if (current === 'ja') return m[1] + '万画素'
      if (current === 'ko') return m[1] + '만 화소'
    }
    return spec
  }
  if (spec === '变焦') return current === 'zh' ? '变焦' : current === 'en' ? 'Zoom' : current === 'ja' ? 'ズーム' : '줌'
  if (spec === '定焦') return current === 'zh' ? '定焦' : current === 'en' ? 'Prime' : current === 'ja' ? '単焦点' : '단초점'
  return spec
}

export function mountLabel(mount, fixedLens) {
  return fixedLens ? t('fixedLens') : t('mountUnit', { m: mount })
}

export function shopLabel(source) {
  return source === 'tb' ? t('shopsTb') : source === 'jd' ? t('shopsJd') : source
}

const KIT_TIER_KEYS = { '铁包': 'tierIron', '铜包': 'tierBronze', '银包': 'tierSilver', '金包': 'tierGold' }
export function kitTierName(name) {
  return KIT_TIER_KEYS[name] ? t(KIT_TIER_KEYS[name]) : t('kitTentative')
}

export function applyStatic(root = globalThis.document) {
  if (root) {
    for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n)
    for (const el of root.querySelectorAll('[data-i18n-ph]')) el.placeholder = t(el.dataset.i18nPh)
    for (const el of root.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria))
    for (const el of root.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle)
  }
  if (globalThis.document) {
    document.documentElement.lang = LANG_TAGS[current]
    document.title = t('docTitle')
  }
}

export function setLang(lang) {
  if (!LANGS.includes(lang) || lang === current) return
  current = lang
  try { localStorage.setItem(STORAGE_KEY, lang) } catch {}
  applyStatic()
  for (const fn of listeners) fn(lang)
}

export function onLangChange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
