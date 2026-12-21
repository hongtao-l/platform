/**
 * 4G 卡剩余流量展示。
 *
 * 无限流量由接口的 unlimited 字段单独标识，不能再按余额正负判断；
 * remainingData / balanceMb 为负表示已超用。
 */

// 列表剩余流量（KB）：无限优先，负值标注已超用。
export function formatRemainingData(record = {}) {
    if (record.unlimited) return '无限'
    const kb = Number(record.remainingData)
    if (!Number.isFinite(kb)) return '-'
    if (kb < 0) return `${kb}KB（已超用）`
    return `${kb}KB`
}

// 用量查询余额（MB）：无限优先，负值展示真实负数并标注已超用。
export function formatBalanceMb(mb, unlimited) {
    if (unlimited) return '无限'
    if (mb === null || mb === undefined || mb === '') return '-'
    const value = Number(mb)
    if (!Number.isFinite(value)) return '-'
    if (value < 0) return `${(value / 1024).toFixed(2)} GB（已超用）`
    return `${(value / 1024).toFixed(2)} GB`
}
