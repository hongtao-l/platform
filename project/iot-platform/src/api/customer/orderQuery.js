import { request } from '@/utils/request.js'

/**
 * 客服增值订单查询（单条件检索）
 * @param {object} params - { searchType, keyword, page, pageSize }
 */
export function searchVasOrder(params) {
    return request.Get('/order/vas/customerSearch', {
        params,
        meta: {  }
    })
}

/**
 * 客服增值订单详情（支持App企业或设备企业权限）
 * @param {string} orderId - 订单ID
 */
export function getCustomerVasOrderDetail(orderId) {
    return request.Get(`/order/vas/customerDetail/${orderId}`, {
        meta: {  }
    })
}
