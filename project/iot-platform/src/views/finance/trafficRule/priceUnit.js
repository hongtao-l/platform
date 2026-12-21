/**
 * 收费配置表单 · 单价/汇率换算与展示口径（纯函数模块）
 *
 * 为什么单独抽一个模块（页面设计 v6「单价单位口径」）：
 * 后端契约 `default_price_cny` / `default_price_usd` / `country_price[].price` 都是
 * **int 分/G**，而 UI 稿要求表单按「元 / 美元」输入（`¥ 0.80 /G`、`$ 0.12 /G`）。
 * 两者差 100 倍，且换算出错**不报错、不崩溃**——只会让运营按错误单价计费（静默错误），
 * 所以换算必须收口到本模块并由 `priceUnit.test.js` 单测守住。
 *
 * 汇率的**精度口径**不在本模块：列表页列与账单口径共用 `@/utils/rate.js` 的 `fmtRate4`
 * （4 位小数，v26），本模块只保留表单提示用的 `formatRate`（2 位起）与包装 `fmtRate4OrDash`。
 */

import { fmtRate4 } from '@/utils/rate.js'

/** 待换算值是否为空（表单清空时 a-input-number 会给 null / 空串） */
function isEmpty(v) {
    return v === null || v === undefined || v === ''
}

/**
 * 分 → 元/美元（表单回显口径，2 位小数对应的 number）
 * @param {number|string} fen 后端返回的「分」
 * @returns {number} 元/美元，异常输入回落 0
 */
export function fen2yuanInput(fen) {
    if (isEmpty(fen)) return 0
    const n = Number(fen)
    if (!Number.isFinite(n)) return 0
    // Math.round 兜住后端若出现小数分的情况，保证回显是整数分
    return Math.round(n) / 100
}

/**
 * 元/美元 → 分（提交口径）
 * @param {number|string} yuan 表单填写的元/美元
 * @returns {number} 整数「分」，异常输入回落 0
 */
export function yuan2fen(yuan) {
    if (isEmpty(yuan)) return 0
    const n = Number(yuan)
    if (!Number.isFinite(n)) return 0
    // 0.29 * 100 = 28.999999999999996，必须四舍五入，否则会少 1 分
    return Math.round(n * 100)
}

/**
 * 国家精细价单价校验：必须 > 0（表单口径的元/美元）
 *
 * 为什么不允许 0：国家精细价的语义是「该国家单独定价」，填 0 等于把这个国家的流量
 * 免费送出去——属于误填（清空/漏填）而非业务诉求，且后端只校验「≥ 0」，不拦住它。
 * 空值返回 true，把「必填」交给 required 规则，避免同一字段弹出两条错误。
 *
 * @param {number|string} yuan 表单填写的元/美元
 * @returns {boolean}
 */
export function isPositivePrice(yuan) {
    if (isEmpty(yuan)) return true
    const n = Number(yuan)
    return Number.isFinite(n) && n > 0
}

/**
 * 汇率展示格式：2 位小数以内补足 2 位（对齐 UI 稿「按汇率 7.20 折算」），
 * 超过 2 位小数则原样精确展示（不得四舍五入成 2 位，否则提示的汇率与实际计费汇率不一致）。
 */
export function formatRate(rate) {
    const n = Number(rate)
    if (!Number.isFinite(n) || n <= 0) return ''
    const scaled = Number((n * 100).toFixed(4)) // 先消掉浮点尾巴再判是否 2 位小数内
    return Number.isInteger(scaled) ? n.toFixed(2) : String(n)
}

/**
 * 列表页「汇率(USD→CNY)」列的展示值：**固定 4 位小数**，值不可用时用 `-` 占位。
 *
 * 精度来源是共享纯模块 `@/utils/rate.js` 的 `fmtRate4`（与账单列表、账单明细表、
 * 账单 Descriptions、下载 Excel 同为后端 `decimal(10,4)` 的 4 位口径），本函数只补
 * 「表格占位符」这一层，避免把 `|| '-'` 散在模板里各写一遍。
 *
 * ⚠️ 与上面的 `formatRate` **语义不同、刻意不合并**：`formatRate` 服务表单里的
 * 实时口语化提示（「按汇率 7.20 折算 ≈ ¥ 0.86/G」，UI 稿原文 2 位），本函数服务列表里
 * 需要与账单逐位核对的汇率值。
 *
 * @param {number|string|null|undefined} rate 后端返回的汇率
 * @returns {string} 形如 `7.2000`；缺省 / 空串 / 非数字 / ≤ 0 → `-`
 */
export function fmtRate4OrDash(rate) {
    return fmtRate4(rate) || '-'
}

/**
 * 海外默认单价下方的实时折算提示（UI 设计 3.1）
 * @param {number|string} usdFen 海外单价「分」
 * @param {number|string} rate 汇率 USD→CNY
 * @returns {string} 形如 `按汇率 7.20 折算 ≈ ¥ 0.86/G`；单价或汇率缺失/为 0 时返回空串
 */
export function overseaCnyTipText(usdFen, rate) {
    const fen = Number(usdFen)
    const r = Number(rate)
    if (!Number.isFinite(fen) || fen <= 0) return ''
    if (!Number.isFinite(r) || r <= 0) return ''
    return `按汇率 ${formatRate(r)} 折算 ≈ ¥ ${(fen * r / 100).toFixed(2)}/G`
}
