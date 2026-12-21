// 增值服务订单「订单来源」「应用方向」「收款方式」展示逻辑（列表 / 详情 / 导出共用）
// 纯函数，便于单元测试

// 收款方式枚举（与后端 order.payment_method 一致）
export const PAYMENT_METHOD_MAP = { 1: '企业自收款', 2: '平台代收款' }

// 赠送来源二级枚举（order_internal_type=2 时生效）
export const GIFT_SOURCE_MAP = { 1: '企业赠送', 2: '平台赠送' }

/**
 * 订单来源 tag 列表
 * @param {{orderInternalType?:number, orderInternalSubType?:number, orderType?:number}} record
 * @returns {Array<{label:string,color:string}>} 无值返回空数组（调用方展示 "-"）
 */
export function orderSourceTags({ orderInternalType, orderInternalSubType, orderType } = {}) {
    // 赠送：赠送 + (企业赠送 / 平台赠送)
    if (orderInternalType === 2) {
        const tags = [{ label: '赠送', color: 'default' }]
        if (GIFT_SOURCE_MAP[orderInternalSubType]) {
            tags.push({ label: GIFT_SOURCE_MAP[orderInternalSubType], color: 'default' })
        }
        return tags
    }
    // 购买
    if (orderInternalType === 1) {
        const tags = [{ label: '购买', color: 'default' }]
        if (orderInternalSubType === 1) {
            tags.push({ label: '常规购买', color: 'default' })
        } else if (orderInternalSubType === 2) {
            tags.push({ label: '活动专享', color: 'default' })
            if (orderType === 4) {
                tags.push({ label: '单次解锁事件记录', color: 'default' })
            }
        }
        return tags
    }
    return []
}

/**
 * 应用方向 tag 列表（设备 + 单设备/多设备；用户仅一个 tag）
 * @param {{applicationDirection?:number, orderType?:number}} record
 * @returns {Array<{label:string,color:string}>} 无值返回空数组（调用方展示 "-"）
 */
export function applicationDirectionTags({ applicationDirection, orderType } = {}) {
    if (applicationDirection === 2) {
        return [{ label: '用户', color: 'default' }]
    }
    if (applicationDirection === 1) {
        const tags = [{ label: '设备', color: 'default' }]
        if (orderType === 1) {
            tags.push({ label: '单设备', color: 'default' })
        } else if (orderType === 2) {
            tags.push({ label: '多设备', color: 'default' })
        }
        return tags
    }
    return []
}

/**
 * 订单来源展示文案（多级用 "-" 拼接），与后端导出口径一致
 */
export function orderSourceExportText({ orderInternalType, orderInternalSubType, orderType } = {}) {
    if (orderInternalType === 2) {
        return GIFT_SOURCE_MAP[orderInternalSubType] ? `赠送-${GIFT_SOURCE_MAP[orderInternalSubType]}` : '赠送'
    }
    if (orderInternalType === 1) {
        if (orderInternalSubType === 1) return '购买-常规购买'
        if (orderInternalSubType === 2) {
            return orderType === 4 ? '购买-活动专享-单次解锁事件记录' : '购买-活动专享'
        }
        return '购买'
    }
    return '-'
}

/**
 * 收款方式展示（列表列 / 导出），与后端枚举一致
 * @param {number} paymentMethod 1企业自收款、2平台代收款
 * @returns {string} 无值时返回 '-'
 */
export function paymentMethodText(paymentMethod) {
    return PAYMENT_METHOD_MAP[paymentMethod] || '-'
}

/**
 * 应用方向展示文案（多级用 "-" 拼接），与后端导出口径一致
 */
export function applicationDirectionExportText({ applicationDirection, orderType } = {}) {
    if (applicationDirection === 2) return '用户'
    if (applicationDirection === 1) {
        if (orderType === 1) return '设备-单设备'
        if (orderType === 2) return '设备-多设备'
        return '设备'
    }
    return '-'
}

/**
 * 是否订阅展示（列表用）
 * @param {number} isSubscription 1订阅、非1非订阅
 * @returns {{label:string,color:string}}
 */
export function subscriptionTag(isSubscription) {
    return Number(isSubscription) === 1
        ? { label: '订阅', color: 'processing' }
        : { label: '非订阅', color: 'default' }
}
