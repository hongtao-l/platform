/**
 * 设备流量账单「按国家拆分明细」表：列定义与格式化口径（页面设计 §4.6 v11 / v12）
 *
 * 口径来源：**用户 UI 稿（2026-09-20）**，表头与格式逐字对齐（汇率为 v12 修正项，见下）：
 *
 *   | 国家        | 流量消耗(G) | 币种 | 单价    | 汇率     | 统计金额(¥) |
 *   | 中国大陆(CN) | 320.000 G  | CNY  | ¥0.80/G | -        | ¥ 256.00   |
 *   | 美国(US)    | 80.000 G   | USD  | $0.10/G | 7.2000   | ¥ 57.60    |
 *
 * ⚠️ 本模块存在的理由：下面四处口径「写错了不会报错，只会在页面上静默显示错值」，
 * 散在 SFC 模板里就无法单测：
 *   1. `unitPrice` 的单位是**分/G**（后端 `device_traffic_bill_detail.unit_price`），
 *      展示必须再 /100，多除或少除都是 100 倍偏差；
 *   2. 「汇率」列**只对 USD 行**有值，CNY 行必须是 `-`（不是 0、不是空）；
 *   3. 「统计金额(¥)」的 `¥` 与金额之间**有一个空格**（UI 稿逐字要求）；
 *   4. 汇率**固定 4 位小数**（`7.2000`）—— 账单 Descriptions 的「汇率(USD→CNY)」与表格
 *      「汇率」列共用 `fmtRate4`，与 Excel 导出的 `decimal(10,4)` 位数对齐（v12）。
 * 口径集中在此并由 `detailColumns.test.js` 钉死，禁止在组件模板里另写一份。
 *
 * ⚠️ 本模块**刻意不 import `@/utils/index.js`**：该文件会连带引入 router / stores / cookies，
 * 在 Node（vitest）环境下无法加载，口径就失去单测防线。`fen2yuanText` 与
 * `@/utils/index.js` 的 `fen2yuan` 保持同一实现（`(fen / 100).toFixed(2)`，`null`/`''` → `'0.00'`），
 * 与 `settleStatus.js` 的处理方式一致。
 *
 * ⚠️ v26 起 `fmtRate4` **不再在本模块内联实现**，而是从 `@/utils/rate.js`（零依赖纯模块）
 * 导入后原样 re-export —— 账单列表页（`../index.vue`）与收费配置列表页
 * （`finance/trafficRule/index.vue`）也要用同一个 4 位小数口径，三处共用一份精度来源。
 * 保持 re-export 是为了让 `BillDetailDrawer.vue` 与 `detailColumns.test.js` 的既有
 * `from './detailColumns.js'` / `from '../detailColumns.js'` 导入路径零改动。
 */

import { fmtRate4 } from '@/utils/rate.js'

export { fmtRate4 }

/** 币种符号：USD → `$`，其余（CNY / 空 / 非法值）→ `¥`（后端只产出 CNY、USD 两种） */
export function currencySymbol(currency) {
    return currency === 'USD' ? '$' : '¥'
}

/** 分 → 元展示（2 位小数），与 `@/utils/index.js#fen2yuan` 同实现 */
export function fen2yuanText(fen) {
    if (fen == null || fen === '') return '0.00'
    return (Number(fen) / 100).toFixed(2)
}

/**
 * 国家列：`中国大陆(CN)`（国家名 + `(国家码)`）。
 * 降级链：名称缺失 → 只显示国家码 → 两者皆空 → `未知`（模板对「未知」另加 tooltip 说明）。
 * 国家名由国家表（`system_area`）在后端补齐，前端只做拼接，不自行按码映射名称。
 */
export function fmtCountry(record) {
    if (!record) return '未知'
    const name = record.countryName
    const code = record.countryCode
    if (name && code) return `${name}(${code})`
    if (name) return name
    if (code) return code
    return '未知'
}

/** 流量消耗(G)：固定 3 位小数 + 空格 + `G`（如 `320.000 G`）；空值按 0 处理，绝不显示 NaN */
export function fmtTrafficGb(trafficGb) {
    return `${(Number(trafficGb) || 0).toFixed(3)} G`
}

/** 单价：`¥0.80/G`（CNY）/ `$0.10/G`（USD） —— ⚠️ unitPrice 是分，必须 /100 */
export function fmtUnitPrice(record) {
    if (!record) return '—'
    return `${currencySymbol(record.currency)}${fen2yuanText(record.unitPrice)}/G`
}

/**
 * 汇率 → **4 位小数**（`7.2` → `7.2000`、`'7.2000'` → `7.2000`）。
 *
 * **实现已迁至 `@/utils/rate.js`（v26，全模块唯一精度来源）**，本文件只做 re-export；
 * 完整口径与「为什么必须 4 位」的论证见该模块的 JSDoc（勿在此处复制一份实现）。
 *
 * 本模块内的调用方：`fmtExchangeRate`（明细表「汇率」列）。
 * `BillDetailDrawer.vue` 的账单 Descriptions「汇率(USD→CNY)」亦 import 本模块的 `fmtRate4`。
 */

/**
 * 明细表「汇率」列：USD 行 4 位小数（`7.2000`），CNY 行显示 `-`。
 *
 * ⚠️ 必须按**币种**判定，不能按「汇率是否为空」判定：后端 `BillOneCompany` 给
 * **每条**明细都写入 `cfg.ExchangeRate` 出账快照（CNY 行也带 `7.2`），CNY 行的汇率并非 0。
 */
export function fmtExchangeRate(record) {
    if (!record || record.currency !== 'USD') return '-'
    return fmtRate4(record.exchangeRate) || '-'
}

/** 统计金额(¥)：`¥ 256.00`（⚠️ `¥` 与金额之间有**一个空格**，UI 稿逐字要求） */
export function fmtAmountCny(amount) {
    return `¥ ${fen2yuanText(amount)}`
}

/**
 * 明细表列定义（顺序 / 表头文案 / 对齐 与 UI 稿逐字一致，勿改）。
 * 合计宽度 820 = 下方 `:scroll="{ x: 820 }"`，两者必须同步修改。
 */
export const DETAIL_COLUMNS = [
    { title: '国家', key: 'countryName', width: 180 },
    { title: '流量消耗(G)', key: 'trafficGb', width: 140, align: 'right' },
    { title: '币种', key: 'currency', width: 100 },
    { title: '单价', key: 'unitPrice', width: 140, align: 'right' },
    { title: '汇率', key: 'exchangeRate', width: 110, align: 'center' },
    { title: '统计金额(¥)', key: 'amount', width: 150, align: 'right' },
]

/** 列宽合计（模板 `a-table :scroll="{ x }"` 使用，避免两处各写一个数字） */
export const DETAIL_TABLE_WIDTH = DETAIL_COLUMNS.reduce((sum, col) => sum + col.width, 0)
