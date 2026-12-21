/**
 * 设备流量统计 · 展示口径纯函数
 *
 * 抽成纯函数模块（无 Vue 依赖）以便单测：本仓库无 @vue/test-utils，
 * 页面级测试走「纯模块 + SFC 源码扫描」（见 cost/trafficBill/index.test.js 的约定）。
 */

/**
 * GB 展示：固定 3 位小数。
 * 后端出参已是 3 位小数的 GB（float64），此处仅兜底格式化（null/NaN/脏值 → 0.000）。
 */
export function fmtGB3(v) {
    const n = Number(v)
    return Number.isFinite(n) ? n.toFixed(3) : '0.000'
}

/**
 * 时间范围文案（抽屉顶部汇总用）。
 * 两端都给 → 「a ~ b」；只给一端 → 「a ~」/「~ b」；都为空 → 「全部」（后端未筛且无数据时）。
 */
export function rangeText(start, end) {
    if (start && end) return `${start} ~ ${end}`
    if (start) return `${start} ~`
    if (end) return `~ ${end}`
    return '全部'
}

/** 扣费商务文案（PRD RULE-004：已配置 / 未配置）。 */
export function chargeConfigText(configured) {
    return configured ? '已配置' : '未配置'
}
