import { getEndTimeStamp } from '@/utils/index.js'
import { request } from '@/utils/request.js'

/**
 * 获取服务订单列表
 * @param {object} params - 查询参数
 */
export function getServicesOrderList(params) {
    return request.Get('/order/vas/list', {
        params: {
            ...params,
            refundEndTime: getEndTimeStamp(params.refundEndTime),
            paymentEndTime: getEndTimeStamp(params.paymentEndTime),
            createdEndTime: getEndTimeStamp(params.createdEndTime),
            lastRefundEndTime: getEndTimeStamp(params.lastRefundEndTime),
        },
        meta: {
            
        }
    })
}

/**
 * 服务订单退款
 * @param {object} data - { orderId, amount, refundType }
 */
export function refundServicesOrder(orderId, data) {
    return request.Post(`/order/vas/refund/${orderId}`, data, {
        meta: {
            
        }
    })
}

/**
 * 导出服务订单
 * @param {object} params - 查询参数
 */
export function exportServicesOrder(params) {
    return request.Get('/order/vas/list/export', {
        params: {
            ...params,
            refundEndTime: getEndTimeStamp(params.refundEndTime),
            paymentEndTime: getEndTimeStamp(params.paymentEndTime),
            createdEndTime: getEndTimeStamp(params.createdEndTime),
            lastRefundEndTime: getEndTimeStamp(params.lastRefundEndTime),
        },
        meta: {  },
    })
}

/**
 * 获取服务订单金额汇总
 * @param {object} params - 查询参数（与列表接口相同）
 */
export function getServicesOrderSummary(params) {
    return request.Get('/order/vas/statistics', {
        params: {
            ...params,
            paymentEndTime: getEndTimeStamp(params.paymentEndTime),
            createdEndTime: getEndTimeStamp(params.createdEndTime)
        },
        meta: {  }
    })
}

/**
 * 获取服务订单详情（含退款记录）
 * @param {String} orderId -orderId
 */
export function getServicesOrderDetail(orderId) {
    return request.Get(`/order/vas/detail/${orderId}`, {
        meta: {
            
        }
    })
}



/**
 * 增值服务订单的列表获取-视图配置
 */
export function getServicesTableViewConfig() {
    return request.Get(`/order/vas/list/viewConfig`, {
        meta: {
            
        }
    })
}

/**
 * 获取退款订单详情（用于退款弹窗展示）
 * @param {String} orderId - 订单ID
 */
export function getRefundOrderDetail(orderId) {
    return request.Get(`/order/vas/refundDetail/${orderId}`, {
        meta: {  }
    })
}

/**
 * 获取增值服务订单套餐筛选选项（基于可见订单权限）
 * @param {object} params - { appId, appCompanyId, deviceCompanyId }
 */
export function getVasOrderPackageOptions(params) {
    return request.Get('/order/vas/packageOptions', {
        params: params || {},
        meta: {  }
    })
}

/**
 * 获取下单应用筛选选项
 * 平台管理员沿用 listAppWithPlatforms 逻辑；非平台管理员合并分润配置中的应用（去重）
 * @param {object} params - { companyId }（companyId 仅平台管理员生效）
 */
export function getVasOrderAppOptions(params) {
    return request.Get('/order/vas/appOptions', {
        params: params || {},
        meta: {  }
    })
}

/**
 * 增值服务订单的列表获取-视图配置
 * @param {String} viewConfig
 */
export function setServicesTableViewConfig(viewConfig) {
    return request.Post(`/order/vas/list/viewConfig`, { viewConfig }, {
        meta: {
            
        }
    })
}

// ==================== 分成订单（订单管理 - 分成订单 tab） ====================
// 口径：仅「分入当前登录企业」的订单（profit_share_batch_order.company_id = 登录企业），
// 与增值服务订单 tab 各自独立；只读，无退款入口，且**无「设备企业」搜索项**
// （deviceCompanyId 由 tabMeta.js 的 buildQueryParams 在该 tab 结构性剔除）。

/**
 * 获取分成订单列表
 * @param {object} params - 查询参数（与增值服务订单列表一致）
 */
export function getShareOrderList(params) {
    return request.Get('/order/share/list', {
        params: {
            ...params,
            refundEndTime: getEndTimeStamp(params.refundEndTime),
            paymentEndTime: getEndTimeStamp(params.paymentEndTime),
            createdEndTime: getEndTimeStamp(params.createdEndTime),
            lastRefundEndTime: getEndTimeStamp(params.lastRefundEndTime),
        },
        meta: {

        }
    })
}

/**
 * 导出分成订单
 * @param {object} params - 查询参数（与列表一致）
 */
export function exportShareOrderList(params) {
    return request.Get('/order/share/list/export', {
        params: {
            ...params,
            refundEndTime: getEndTimeStamp(params.refundEndTime),
            paymentEndTime: getEndTimeStamp(params.paymentEndTime),
            createdEndTime: getEndTimeStamp(params.createdEndTime),
            lastRefundEndTime: getEndTimeStamp(params.lastRefundEndTime),
        },
        meta: {  },
    })
}

/**
 * 获取分成订单金额汇总
 * @param {object} params - 查询参数（与列表接口相同）
 */
export function getShareOrderStatistics(params) {
    return request.Get('/order/share/statistics', {
        params: {
            ...params,
            paymentEndTime: getEndTimeStamp(params.paymentEndTime),
            createdEndTime: getEndTimeStamp(params.createdEndTime)
        },
        meta: {  }
    })
}

/**
 * 获取分成订单套餐筛选选项（仅分入本企业分成订单中出现过的套餐）
 * @param {object} params - { appId, appCompanyId, deviceCompanyId }
 */
export function getShareOrderPackageOptions(params) {
    return request.Get('/order/share/packageOptions', {
        params: params || {},
        meta: {  }
    })
}

/**
 * 分成订单列表-视图配置（与增值服务订单 tab 独立存储，互不覆盖）
 */
export function getShareOrderListViewConfig() {
    return request.Get(`/order/share/list/viewConfig`, {
        meta: {

        }
    })
}

/**
 * 保存分成订单列表-视图配置
 * @param {String} viewConfig
 */
export function setShareOrderListViewConfig(viewConfig) {
    return request.Post(`/order/share/list/viewConfig`, { viewConfig }, {
        meta: {

        }
    })
}
