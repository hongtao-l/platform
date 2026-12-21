// 订单「是否试用 / 试用时长」展示逻辑（App订单列表、订单详情、客服订单详情共用）
// 纯函数，便于单元测试；后端只原样透传 isTrial / trialDuration / trialUnit，不翻译单位。

// 与后端 order.is_trial 一致：1是、2否
export const IS_TRIAL_MAP = { 1: '是', 2: '否' }

/**
 * 是否试用 tag（列表用）
 * @param {number} isTrial 1是；非 1（含 0/2 及空值）为否
 * @returns {{label:string,color:string}}
 */
export function trialTag(isTrial) {
    // 1=是；非 1（含 0/2 及历史空值）一律为否：历史订单 is_trial 大量为 0，业务上同为非试用
    return Number(isTrial) === 1
        ? { label: '是', color: 'green' }
        : { label: '否', color: 'default' }
}

/**
 * 试用时长单位归一：老生态 market_unit 可能是 天/日/day/d、月/month/m、年/year/y
 * （与后端 models.order.mapDurationUnit 的兼容映射一致），统一展示中文；未知单位原样返回。
 * @param {string} unit
 * @returns {string}
 */
export function trialUnitLabel(unit) {
    const u = String(unit ?? '').trim()
    if (!u) return ''
    const lower = u.toLowerCase()
    if (['1', 'day', 'days', 'd', '天', '日'].includes(lower)) return '天'
    if (['2', 'month', 'months', 'm', '月'].includes(lower)) return '月'
    if (['3', 'year', 'years', 'y', '年'].includes(lower)) return '年'
    return u
}

/**
 * 试用时长展示：trial_duration 拼接 trial_unit（如 "7天" / "1月" / "1年"）
 * @param {number} trialDuration 试用时长
 * @param {string} trialUnit 试用时长单位
 * @returns {string} 未试用（时长 <= 0）返回 "-"
 */
export function trialDurationText(trialDuration, trialUnit) {
    const duration = Number(trialDuration) || 0
    if (duration <= 0) return '-'
    return `${duration}${trialUnitLabel(trialUnit)}`
}
