/**
 * 汇率展示口径 · 纯函数模块（设备流量计费 web 端唯一精度来源）
 *
 * **为什么单独抽一个模块**：本模块的调用方横跨 `finance/trafficRule`（收费配置列表）
 * 与 `cost/trafficBill`（账单列表 + 账单明细）两个目录，二者互不依赖；把 `fmtRate4`
 * 放在任一业务目录下都会让另一个目录反向依赖业务模块。此前 `cost/trafficBill/detailColumns.js`
 * 内联实现一份，若列表页再各写一份，就会出现「同一张账单的汇率在列表 / 明细 / Descriptions
 * 三处各显示一种位数」的静默错值。
 *
 * ⚠️ 本模块**刻意零依赖**（不 import `@/utils/index.js`）：该文件会连带引入
 * router / stores / cookies，在 Node（vitest）环境下无法加载，口径就失去单测防线。
 *
 * 口径与页面设计《设备流量计费-页面设计》§4.1「汇率展示口径（v26）」一致。
 */

/**
 * 汇率 → **固定 4 位小数**（`7.2` → `7.2000`、`'7.2000'` → `7.2000`、`1` → `1.0000`）。
 *
 * **为什么必须是 4 位**（用户 2026-09-21 指令：「finance/traffic-rule cost/traffic-bill
 * 两个列表汇率都应该显示 4 位小数」）：汇率是后端 `decimal(10,4)` 的出账快照
 * （`db/migration/030_device_traffic_billing.sql` L30/L72/L103），下载 Excel 的
 * Sheet1/Sheet2 写原始 4 位字符串、Sheet3 用 `decimal.StringFixed(4)`；页面若少位
 * （`7.2` / `7.20`）就与导出文件对不上，运营拿页面数字核对 Excel 时会怀疑数据不一致。
 *
 * 值不可用（缺省 / 空串 / 非数字 / ≤ 0）返回**空串**，占位符由调用方决定
 * （表格「汇率」列用 `-`、账单 Descriptions 用 `—`）：汇率 ≤ 0 在出账阶段即被拦截
 * （`CalcDetailAmount` 要求 > 0），能落进账单的只可能是脏数据，
 * 显示成 `0.0000` 会被读成一个真实汇率。
 *
 * @param {number|string|null|undefined} value 后端返回的汇率（多为 float64，也可能是字符串）
 * @returns {string} 形如 `7.2000`；值不可用时为空串
 */
export function fmtRate4(value) {
    if (value == null || value === '') return ''
    const rate = Number(value)
    if (!Number.isFinite(rate) || rate <= 0) return ''
    return rate.toFixed(4)
}
