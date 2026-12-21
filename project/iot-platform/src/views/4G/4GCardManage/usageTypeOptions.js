export const USAGE_TYPE_SELF = 1
export const USAGE_TYPE_TRANSFER = 2

/**
 * 构建 4G 卡导入「用途」选项。
 * 卡商已绑定流量池（poolId > 0）时禁用「调拨流量卡」。
 * @param {boolean} isPoolBound 卡商是否已绑定流量池
 */
export function buildUsageTypeOptions(isPoolBound) {
    return [
        { label: '自用流量卡', value: USAGE_TYPE_SELF },
        { label: '调拨流量卡', value: USAGE_TYPE_TRANSFER, disabled: !!isPoolBound },
    ]
}

/**
 * 卡商名称：未验签/验签失败加前缀。
 * @param {{merchantName: string, signStatus: number}} item
 */
export function formatMerchantName(item) {
    const kv = {
        0: '待验签',
        2: '验签失败',
    }
    return item.signStatus === 1 ? item.merchantName : `【${kv[item.signStatus]}】${item.merchantName}`
}

/**
 * 构建导入 4G 卡的卡商选项；透传 poolId / poolName 供「流量池（名称）」标签展示。
 * `getFlowMerchantOptions` 已连表返回 `poolName`。
 * @param {Array} merchants 卡商列表
 */
export function buildMerchantOptions(merchants) {
    return (merchants || []).map(item => ({
        value: item.id,
        label: formatMerchantName(item),
        disabled: item.signStatus !== 1,
        poolId: item.poolId,
        poolName: item.poolId > 0 ? (item.poolName || '') : '',
    }))
}

/**
 * 流量池标签文案：有名称时展示「流量池（名称）」，无名称时降级为「流量池」。
 * @param {string} poolName 流量池名称
 */
export function formatPoolTag(poolName) {
    return poolName ? `流量池（${poolName}）` : '流量池'
}

/**
 * 多流量池标签文案：名称用「、」连接；无名称时降级为「流量池」。
 * @param {string[]} poolNames 流量池名称列表
 */
export function formatPoolNames(poolNames) {
    const names = (poolNames || []).filter(Boolean)
    return names.length ? `流量池（${names.join('、')}）` : '流量池'
}


