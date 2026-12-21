/**
 * 推荐位策略 —— 原型阶段本地数据
 *
 * 对应真实接口：
 *   getAppRecommendSlots()      → MOCK_RECOMMEND_APPS（左侧应用 / 推荐位树）
 *   getRecommendStrategyList()  → buildMockStrategies()（策略列表）
 *   getStrategyFunnelList()     → MOCK_STRATEGY_FUNNELS（漏斗配置步骤里的漏斗与套餐层）
 *   getRecommendTemplateList()  → MOCK_RECOMMEND_TEMPLATES（模板卡片）
 *   getUserSegmentList(2)       → MOCK_USER_SEGMENTS（投放用户分群）
 *
 * 后端就绪后删除本文件的 MOCK 常量，并去掉各处 prototypeOnly 分支即可。
 */

/** 占位图（离线可用，不依赖外链） */
function makeThumb(bg, label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="360">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg}" stop-opacity="1"/>
      <stop offset="100%" stop-color="#111827" stop-opacity="0.85"/>
    </linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <text x="50%" y="48%" fill="#ffffff" font-size="18" font-family="sans-serif" text-anchor="middle">${label}</text>
  </svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** 左侧「应用 / 推荐位」树（结构与 getAppRecommendSlots 返回一致） */
export const MOCK_RECOMMEND_APPS = [
  {
    appCode: 'CameraPro',
    appName: 'CameraPro',
    slots: [
      { id: 11, name: '首页弹窗', code: 'ALL_HOME_BS_003' },
      { id: 12, name: 'SD卡回放弹窗', code: 'SD_RP_BS_001' }
    ]
  },
  {
    appCode: 'Cleaner',
    appName: 'Cleaner',
    slots: [{ id: 21, name: '云回放弹窗', code: 'CS_RP_BS_002' }]
  }
]

/** 策略第二步「选择漏斗」候选：漏斗 = 4 个漏斗位（packageId / 套餐底价等） */
export const MOCK_STRATEGY_FUNNELS = [
  {
    id: 1001,
    name: '首页弹窗漏斗（4 位）',
    funnelConfig: [
      {
        position: 1,
        packageId: 'PKG_50G_Y',
        packageName: '50GB 云存储年卡',
        platformCostCny: 900,
        platformCostUsd: 120,
        regionalPricingSub: { defaultPriceUsd: 199, overrides: [{ country: 'JP', price: 2200 }] },
        regionalPricingNonSub: { defaultPriceUsd: 1599, overrides: [] }
      },
      {
        position: 2,
        packageId: 'PKG_100G_Y',
        packageName: '100GB 云存储年卡',
        platformCostCny: 1500,
        platformCostUsd: 210,
        regionalPricingSub: { defaultPriceUsd: 349, overrides: [] },
        regionalPricingNonSub: { defaultPriceUsd: 2699, overrides: [{ country: 'US', price: 2499 }] }
      },
      {
        position: 3,
        packageId: 'PKG_200G_Y',
        packageName: '200GB 云存储年卡',
        platformCostCny: 2700,
        regionalPricingSub: { defaultPriceUsd: 599, overrides: [] }
      },
      {
        position: 4,
        packageId: 'PKG_AI_001',
        packageName: 'AI 智能修图增值包',
        platformCostCny: 3200
      }
    ]
  },
  {
    id: 1002,
    name: '续费挽留漏斗（2 位）',
    funnelConfig: [
      {
        position: 1,
        packageId: 'PKG_100G_Y',
        packageName: '100GB 云存储年卡',
        platformCostCny: 1500,
        regionalPricingSub: { defaultPriceUsd: 349, overrides: [] }
      },
      {
        position: 2,
        packageId: 'PKG_50G_Y',
        packageName: '50GB 云存储年卡',
        platformCostCny: 900
      }
    ]
  }
]

/** 策略模板卡片（TemplateCardPanel 需要 code / name / image） */
export const MOCK_RECOMMEND_TEMPLATES = [
  { code: 'TPL_DARK', name: '深色促销卡', image: makeThumb('#4f46e5', '深色促销卡') },
  { code: 'TPL_LIGHT', name: '浅色简约卡', image: makeThumb('#0ea5e9', '浅色简约卡') },
  { code: 'TPL_GRADIENT', name: '渐变优惠卡', image: makeThumb('#db2777', '渐变优惠卡') }
]

/** 投放用户分群（getUserSegmentList(2) 的 list 结构） */
export const MOCK_USER_SEGMENTS = [
  { code: 'SEG_NEW', name: '新注册用户（7 天内）' },
  { code: 'SEG_FREE', name: '未开通云存储用户' },
  { code: 'SEG_EXPIRE', name: '套餐 3 天内到期' },
  { code: 'SEG_HIGH_USE', name: '高频回放用户' }
]

/**
 * 策略列表（按推荐位编码生成，结构对齐后端）
 * createdAt 为秒级时间戳，与真实列表 formatTime(timestamp * 1000) 一致。
 */
export function buildMockStrategies(slotCode) {
  const base = {
    appCode: slotCode === 'CS_RP_BS_002' ? 'Cleaner' : 'CameraPro',
    slotCode,
    popupInterval: 24,
    createdAt: 1759478400
  }
  return [
    {
      ...base,
      id: 2001,
      name: '默认策略（兜底）',
      isDefault: 1,
      remark: '未命中其他策略时展示，不可删除',
      cooldownDays: null,
      deliveryRegion: 3,
      userSegments: [],
      // 默认策略用占位分群 0（与后端 DEFAULT_SEGMENT_CODE 一致）
      funnelRules: [{ priority: 1, segmentCode: '0', funnelId: 1001, templateIds: ['TPL_DARK', 'TPL_DARK', 'TPL_LIGHT', ''] }]
    },
    {
      ...base,
      id: 2002,
      name: '新用户首月促单',
      isDefault: 0,
      remark: '新注册 7 天内用户，走 50GB 首购漏斗',
      cooldownDays: 3,
      deliveryRegion: 1,
      userSegments: ['SEG_NEW', 'SEG_FREE'],
      createdAt: 1759996800,
      funnelRules: [
        { priority: 1, segmentCode: 'SEG_NEW', funnelId: 1002, templateIds: ['TPL_GRADIENT', 'TPL_LIGHT'] },
        { priority: 2, segmentCode: 'SEG_FREE', funnelId: 1001, templateIds: ['TPL_DARK', 'TPL_DARK', 'TPL_LIGHT', ''] }
      ]
    }
  ]
}
