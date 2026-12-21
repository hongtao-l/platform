/**
 * 自定义售卖 — 纯逻辑工具（可单测，不依赖组件/接口）
 */

/** 系统平台枚举 → 展示文案 */
export const PLATFORM_TYPE_LABELS = {
  1: 'iOS',
  2: 'Android',
  3: '微信小程序',
  4: 'Windows',
  5: 'macOS',
  6: 'Linux',
  7: 'Web-H5',
  8: 'Android(HarmonyOS)',
}

/** 上架区域枚举 → 展示文案 */
export const REGION_LABELS = {
  1: '国内',
  2: '海外',
}

export function platformLabel(type) {
  return PLATFORM_TYPE_LABELS[type] || '未知'
}

export function regionLabel(region) {
  return REGION_LABELS[region] || '未知'
}

/**
 * 分类树 → a-tree 数据（含「所有分类」「未分类」两个固定节点）
 * @param {Array} nodes 后端分类树
 * @param {{total:number, uncategorized:number}} counts
 */
export function buildCategoryTreeData(nodes, counts = {}) {
  const fixed = [
    { id: 'all', name: '所有分类', count: counts.total || 0, nodeType: 'all', children: [] },
    { id: 'uncategorized', name: '未分类', count: counts.uncategorized || 0, nodeType: 'uncategorized', children: [] },
  ]
  return [...fixed, ...toCategoryNodes(nodes)]
}

function toCategoryNodes(nodes) {
  return (nodes || []).map((n) => ({
    id: n.id,
    name: n.name,
    count: n.packageCount ?? n.selfPackageCount ?? 0,
    nodeType: 'category',
    level: n.level,
    parentId: n.parentId,
    code: n.code,
    nameMultilingual: n.nameMultilingual,
    children: toCategoryNodes(n.children),
  }))
}

/** 分类树 → a-tree-select 选项（含「未分类」，value=0） */
export function buildCategorySelectOptions(nodes, includeUncategorized = true) {
  const options = toSelectOptions(nodes)
  if (includeUncategorized) {
    return [{ value: 0, title: '未分类' }, ...options]
  }
  return options
}

function toSelectOptions(nodes) {
  return (nodes || []).map((n) => {
    const children = toSelectOptions(n.children)
    const item = { value: n.id, title: n.name }
    if (children.length) item.children = children
    return item
  })
}

/** 树数据拍平（用于按 id 查节点） */
export function flattenTree(nodes) {
  const out = []
  const walk = (list) => {
    for (const n of list || []) {
      out.push(n)
      walk(n.children)
    }
  }
  walk(nodes)
  return out
}

/**
 * 判断 candidateId 是否位于 rootId 的子树内（含自身），用于分类拖拽防环。
 * @param {Array} flat flattenTree 的结果
 * @param {number|string} rootId 被拖动的分类
 * @param {number|string} candidateId 候选落点分类
 */
export function isInCategorySubtree(flat, rootId, candidateId) {
  if (!candidateId) return false
  const parentOf = new Map((flat || []).map((n) => [n.id, n.parentId || 0]))
  let cur = candidateId
  for (let i = 0; i <= parentOf.size; i++) {
    if (cur === rootId) return true
    const parent = parentOf.get(cur)
    if (!parent) return false
    cur = parent
  }
  return false
}

/** 分 → 元（>0 才返回两位小数字符串，否则空串） */
export function fmtYuan(v) {
  const n = Number(v)
  if (!Number.isFinite(n) || n <= 0) return ''
  return (n / 100).toFixed(2)
}

/** 区域定价（海外）是否已配置（与后端 isZeroRegionalPriceConfig 口径一致） */
export function hasRegionalPricing(cfg) {
  return !!cfg && (Number(cfg.defaultPriceUsd) > 0 || (cfg.overrides || []).length > 0)
}

/** 区域定价摘要：默认价 + 覆盖国数量（未配置返回空串） */
export function regionalSummary(cfg) {
  if (!hasRegionalPricing(cfg)) return ''
  const dv = Number(cfg.defaultPriceUsd)
  const parts = [dv > 0 ? `默认 $${(dv / 100).toFixed(2)}` : '无默认价']
  parts.push(`${(cfg.overrides || []).length} 国覆盖`)
  return parts.join(' · ')
}

/** 区域定价覆盖明细（tooltip 用） */
export function regionalTips(cfg) {
  return (cfg?.overrides || []).map((o) => `${o.countryCode} · $${(Number(o.priceUsd) / 100).toFixed(2)}`)
}

/** 套餐底价（平台成本）：¥ / $，只读 */
export function platformCostText(pkg) {
  const parts = []
  const cny = fmtYuan(pkg?.platformCostCny)
  if (cny) parts.push(`¥${cny}`)
  const usd = fmtYuan(pkg?.platformCostUsd)
  if (usd) parts.push(`$${usd}`)
  return parts.join(' / ') || '-'
}

/**
 * 售价行：订阅/非订阅分开（与「套餐配置」口径一致）
 * - overseas=false → 国内售价（¥）
 * - overseas=true  → 海外售价（区域定价摘要 + tooltip 覆盖明细）
 * @returns {Array<{label:string,text:string,tips:string[]}>}
 */
export function priceRows(record, { overseas = false } = {}) {
  if (!record) return []
  if (record.isFree === 1) return [{ label: '', text: '免费套餐', tips: [] }]
  const rows = []
  if (record.isSubscription === 1) {
    rows.push(
      overseas
        ? { label: '订阅制', text: regionalSummary(record.regionalPricingSub) || '未配置', tips: regionalTips(record.regionalPricingSub) }
        : { label: '订阅制', text: fmtYuan(record.salePriceCny) ? `¥${fmtYuan(record.salePriceCny)}` : '未配置', tips: [] },
    )
  }
  if (record.isNoSubscription === 1) {
    rows.push(
      overseas
        ? { label: '非订阅', text: regionalSummary(record.regionalPricingNonSub) || '未配置', tips: regionalTips(record.regionalPricingNonSub) }
        : { label: '非订阅', text: fmtYuan(record.noSubscriptionPriceCny) ? `¥${fmtYuan(record.noSubscriptionPriceCny)}` : '未配置', tips: [] },
    )
  }
  return rows
}

/** 解析发布区域 JSON（脏数据退化空数组） */
export function parseReleaseArea(value) {
  if (Array.isArray(value)) return value
  if (!value) return []
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
  return []
}
