/**
 * 企业详情「商务信息」Tab ·「设备流量商务」区块展示口径（纯函数模块）
 *
 * 数据来源：`GET /finance/traffic/config/company/info`
 *   → `device_traffic_charge_config_company`（企业 ↔ 收费配置关联；一企业一配置，`uk_company`）
 *     ⋈ `device_traffic_charge_config`（价格模板：`name` / `default_price_cny` / `default_price_usd` /
 *        `exchange_rate` / `country_price` JSON）
 *   国家名由后端用 `system_area(level = 1)` 补进 `countryPrice[].countryName`。
 *
 * 为什么单独抽一个模块（页面设计 §4.8 v27）：
 *  ① 后端单价一律是 **int「分/G」**（`default_price_cny` / `default_price_usd` /
 *     `country_price[].price`），而 UI 稿要求 `¥ 0.80 /G` 这种两位小数展示 ——
 *     换算写错**不报错、不崩溃**，只会把价格显示成 100 倍（静默错误），必须由单测钉住；
 *  ② 「未关联收费配置」是**正常业务态**（RULE-002：未关联的企业不产生流量扣费），
 *     与「接口异常」必须能区分，故空模型回落下沉到本模块，模板里不再散落 `?.` 兜底，
 *     也让「未关联文案随 disabled 切换」这句三元表达式可被单测覆盖。
 *
 * ⚠️ 刻意**不 import `@/utils/index.js`**（其 `fen2yuan` 与下面的 `fenToYuan` 同口径）：
 *   该文件顶层引入 `@/api/login.js` / `@/router/index.js` / `@/stores/app.js`，而 vitest 默认
 *   `environment = node`（无 window/document），import 阶段就会失败。故在本模块内复刻
 *   `fenToYuan`，语义与 `utils/index.js` 的 `fen2yuan` 逐字对齐并由单测守住。
 *   同一处理手法见 `cost/trafficBill/detailColumns.js`、`cost/trafficBill/settleStatus.js`。
 */

// 复用收费配置表单的汇率展示口径（2 位小数以内补足 2 位）：`7.2` → `7.20`。
// 复用而非另写 toFixed(2)，避免「收费配置列表页 7.20 / 企业详情 7.2」这类同值不同形的漂移。
// 注意与 `@/utils/rate.js` 的 `fmtRate4`（4 位）**语义不同**：后者服务「与下载 Excel 的出账快照
// 逐位核对」的账单侧页面；本区块展示的是收费配置**当前汇率**（可编辑的配置值，非账单快照），
// 且用户 UI 稿写的就是 `7.20`。若后续要求与列表页统一为 4 位，只需改这一处 import。
import { formatRate } from '@/views/finance/trafficRule/priceUnit.js'

/** 数值/文案不可用时的占位符（与本页其它区块的 `—` 口径一致） */
export const PLACEHOLDER = '—'

/** 国家精细价未配置时的文案（未覆盖的国家回退使用海外默认单价） */
export const NO_COUNTRY_PRICE_TEXT = '未配置（回退海外默认单价）'

/** 单价单位后缀（UI 稿：`¥ 0.80 /G`） */
export const PRICE_UNIT_SUFFIX = '/G'

/**
 * 平台侧《设备流量商务》（收费配置管理）页路由 —— 「去修改」超链的跳转目标。
 *
 * 收口为常量而非在模板里写死字符串：该路由由 `router/manage.js` 的平台路由表声明
 * （`meta.key = 'finance:trafficRule'`、`title = '设备流量商务'`）。路径一旦改名，
 * 模板里的字面量会**静默变成死链**（点击无反应或落到 404），故由单测断言
 * 「常量值确实存在于 `router/manage.js` 中」来守住（`trafficBusinessDisplay.test.js`）。
 */
export const TRAFFIC_CONFIG_ROUTE = '/finance/traffic-rule'

/**
 * 分 → 元/美元文本（固定 2 位小数）。语义与 `@/utils/index.js` 的 `fen2yuan` 一致。
 * @param {number|string|null|undefined} fen 后端返回的「分」
 * @returns {string} 如 80 → `'0.80'`；空值/非数字 → `'0.00'`
 */
export function fenToYuan(fen) {
  if (fen === null || fen === undefined || fen === '') return '0.00'
  const n = Number(fen)
  if (!Number.isFinite(n)) return '0.00'
  return (n / 100).toFixed(2)
}

/** 未关联收费配置时的空展示模型（每次返回新对象，避免调用方改动共享引用） */
export function emptyTrafficBusiness() {
  return {
    associated: false,
    ruleName: '',
    domesticPrice: fenToYuan(null),
    overseaPrice: fenToYuan(null),
    exchangeRate: '',
    countryPrices: [],
    hasCountryPrice: false,
  }
}

/**
 * 单个国家精细价 → Tag 文案，如 `美国 $ 0.10/G`。
 *
 * - 国家名缺失（该国家码不在 `system_area(level = 1)` 中）时**回退国家码**；
 *   两者都空则返回空串，由调用方过滤掉，避免渲染出一个空白 Tag；
 * - **币种感知**：`currency = 'CNY'` → `¥`，其余（含缺省、`USD`）→ `$`。
 *   收费配置表单只产出 USD，但后端 `CountryPriceMap.Validate` 允许 CNY，
 *   硬编码 `$` 会让存量 CNY 数据展示错币种（属静默错误）。
 *
 * @param {{countryCode?: string, countryName?: string, price?: number, currency?: string}} item
 * @returns {string}
 */
export function formatCountryPriceLabel(item) {
  if (!item || typeof item !== 'object') return ''
  const name = String(item.countryName ?? '').trim() || String(item.countryCode ?? '').trim()
  if (!name) return ''
  const symbol = String(item.currency ?? '').trim().toUpperCase() === 'CNY' ? '¥' : '$'
  return `${name} ${symbol} ${fenToYuan(item.price)}${PRICE_UNIT_SUFFIX}`
}

/**
 * 接口响应 → 区块展示模型。
 *
 * 非对象 / `associated !== true`（含 `undefined`、`null`、`false`）一律回落空模型：
 * 后端「未关联」返回的是 `associated = false` 的正常响应，前端不得据此报错或显示空白卡片。
 *
 * @param {object} raw `GetCompanyTrafficConfigInfoResp`
 * @returns {{associated: boolean, ruleName: string, domesticPrice: string, overseaPrice: string,
 *            exchangeRate: string, countryPrices: Array<{key: string, label: string}>,
 *            hasCountryPrice: boolean}}
 */
export function normalizeTrafficBusiness(raw) {
  if (!raw || typeof raw !== 'object' || raw.associated !== true) return emptyTrafficBusiness()

  const list = Array.isArray(raw.countryPrice) ? raw.countryPrice : []
  const countryPrices = []
  const seen = new Set()
  for (const item of list) {
    const label = formatCountryPriceLabel(item)
    if (!label) continue
    // 后端已按国家码升序返回；这里再挡一次重复国家码，避免同一国家渲染出两个 Tag
    const key = String(item.countryCode ?? '').trim() || label
    if (seen.has(key)) continue
    seen.add(key)
    countryPrices.push({ key, label })
  }

  return {
    associated: true,
    ruleName: String(raw.name ?? '').trim() || PLACEHOLDER,
    domesticPrice: fenToYuan(raw.defaultPriceCny),
    overseaPrice: fenToYuan(raw.defaultPriceUsd),
    exchangeRate: formatRate(raw.exchangeRate) || PLACEHOLDER,
    countryPrices,
    hasCountryPrice: countryPrices.length > 0,
  }
}

/**
 * 未关联收费配置时的提示文案。
 *
 * `disabled = true` 是**企业自助端**（`views/company/companyInfo/components/certified.vue`），
 * 文案面向企业自己「暂不产生扣费」；平台端（`views/company/subCompany/details.vue`）是
 * 平台管理员在看某个企业，文案是陈述「该企业不产生流量扣费」。
 *
 * @param {boolean} disabled
 * @returns {string}
 */
export function resolveTrafficEmptyText(disabled) {
  return disabled
    ? '未关联收费配置，暂不产生设备流量扣费'
    : '未关联收费配置，该企业不产生流量扣费'
}
