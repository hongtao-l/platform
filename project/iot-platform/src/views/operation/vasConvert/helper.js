/**
 * 增值转化运营 — 绑定产品 / 产品选择纯逻辑（可单测）
 *
 * 说明：抽屉（StrategyFormDrawer.vue）与添加产品弹窗（AddProductModal.vue）共用；
 *      不依赖 Vue / antdv-next / 接口层，便于 vitest 直接单测。
 * 设计文档：herness/02-技术设计/web端/页面设计/增值转化运营-页面设计.md §3.6
 */

/** 绑定行唯一键：企业 + 产品（productId 全局唯一，但仍带企业兜底） */
export function boundKey(companyId, productId) {
  return `${companyId ?? ''}:${productId ?? ''}`
}

/**
 * 自然序比较：纯数字按数值大小（PID_9 < PID_120），其余按中文/本地化字符串比较
 * @returns {number} 负数 / 0 / 正数，可直接给 Array#sort
 */
export function compareNatural(a, b) {
  const sa = String(a ?? '').trim()
  const sb = String(b ?? '').trim()
  const na = Number(sa)
  const nb = Number(sb)
  if (sa !== '' && sb !== '' && Number.isFinite(na) && Number.isFinite(nb)) return na - nb
  return sa.localeCompare(sb, 'zh-Hans-CN')
}

/**
 * 合并绑定产品（按 companyId + productId 去重，唯一键已存在则忽略）
 * @param {Array<{companyId: string, productId: string}>} bound 抽屉现有绑定产品
 * @param {Array<{companyId: string, productId: string}>} incoming 弹窗确认添加的产品
 * @returns {{ list: Array, added: number, duplicateCount: number }}
 */
export function mergeBoundProducts(bound = [], incoming = []) {
  const list = (Array.isArray(bound) ? bound : [])
    .filter((p) => p && p.companyId && p.productId)
    .map((p) => ({ companyId: p.companyId, productId: p.productId }))
  const seen = new Set(list.map((p) => boundKey(p.companyId, p.productId)))
  let added = 0
  let duplicateCount = 0

  ;(Array.isArray(incoming) ? incoming : []).forEach((p) => {
    if (!p || !p.companyId || !p.productId) return
    const key = boundKey(p.companyId, p.productId)
    if (seen.has(key)) {
      duplicateCount += 1
      return
    }
    seen.add(key)
    list.push({ companyId: p.companyId, productId: p.productId })
    added += 1
  })

  return { list, added, duplicateCount }
}

/**
 * 过滤掉已在绑定列表中的产品（弹窗平铺列表「已在绑定列表中的产品已自动排除」）
 * @param {Array<{companyId: string, productId: string}>} products 企业产品全量
 * @param {Array<{companyId: string, productId: string}>} bound 抽屉现有绑定产品
 */
export function excludeBoundProducts(products = [], bound = []) {
  const boundKeys = new Set(
    (Array.isArray(bound) ? bound : [])
      .filter((p) => p && p.companyId && p.productId)
      .map((p) => boundKey(p.companyId, p.productId))
  )
  return (Array.isArray(products) ? products : []).filter(
    (p) => p && !boundKeys.has(boundKey(p.companyId, p.productId))
  )
}

/**
 * 绑定产品列表内搜索过滤
 * @param {Array} rows 绑定产品展示行（含 productName / productId）
 * @param {'1'|'2'} type '1' 按产品名称模糊 / '2' 按产品ID 模糊
 * @param {string} keyword 搜索词（空 = 不过滤）
 */
export function filterBoundRows(rows = [], type = '1', keyword = '') {
  const kw = String(keyword ?? '').trim().toLowerCase()
  if (!kw) return Array.isArray(rows) ? rows : []
  return (Array.isArray(rows) ? rows : []).filter((row) => {
    if (!row) return false
    if (type === '2') {
      const id = String(row.productId ?? '').toLowerCase()
      // 支持输入 1203 或 PID_1203 两种写法
      return id.includes(kw) || `pid_${id}`.includes(kw)
    }
    return String(row.productName ?? '').toLowerCase().includes(kw)
  })
}

/**
 * 弹窗「选择产品」候选集：先排除已绑定，再按关键字过滤（2026-10-21 新增）
 *
 * 两步顺序固定：排除先于搜索 —— 已绑定产品即便命中关键字也不应出现在候选集里。
 * 分页由调用方用 `paginateList` 串在后面（搜索/翻页共用同一份结果，total 取过滤后条数）。
 * @param {Array<{companyId: string, productId: string, productName: string}>} products 企业产品全量
 * @param {Array<{companyId: string, productId: string}>} bound 抽屉现有绑定产品
 * @param {'1'|'2'} type '1' 按产品名称模糊 / '2' 按产品ID 模糊
 * @param {string} keyword 搜索词（空 = 不过滤）
 */
export function buildProductPickerList(products = [], bound = [], type = '1', keyword = '') {
  return filterBoundRows(excludeBoundProducts(products, bound), type, keyword)
}

/**
 * 按企业分组排序：企业名称 → 企业ID → 产品ID（自然序），
 * 使同一企业的绑定产品在列表中连续成组
 */
export function sortBoundRows(rows = []) {
  return [...(Array.isArray(rows) ? rows : [])].sort((a, b) => {
    const byName = compareNatural(a?.companyName ?? '', b?.companyName ?? '')
    if (byName !== 0) return byName
    const byCompanyId = compareNatural(a?.companyId ?? '', b?.companyId ?? '')
    if (byCompanyId !== 0) return byCompanyId
    return compareNatural(a?.productId ?? '', b?.productId ?? '')
  })
}

/**
 * 前端分页（页码越界自动回落到末页，避免删除后停在空白页）
 * @returns {{ rows: Array, total: number, currentPage: number, totalPage: number }}
 */
export function paginateList(list = [], page = 1, pageSize = 10) {
  const source = Array.isArray(list) ? list : []
  const total = source.length
  const size = Number(pageSize) > 0 ? Math.floor(Number(pageSize)) : 10
  const totalPage = Math.max(1, Math.ceil(total / size))
  const rawPage = Math.floor(Number(page)) || 1
  const currentPage = Math.min(Math.max(1, rawPage), totalPage)
  const start = (currentPage - 1) * size
  return { rows: source.slice(start, start + size), total, currentPage, totalPage }
}
