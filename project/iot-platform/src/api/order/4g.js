import { getEndTimeStamp } from '@/utils/index.js'
import { request } from '@/utils/request.js'

/**
 * 获取 4G 订单列表
 * @param {object} params - 查询参数
 */
export function get4gOrderList(params) {
    return request.Get('/order/flowCard/list', {
        params: {
            ...params, refundEndTime: getEndTimeStamp(params.refundEndTime),
            paymentEndTime: getEndTimeStamp(params.paymentEndTime),
        },
        meta: {
            
        }
    })
}

/**
 * 导出 4G 订单
 * @param {object} params - 查询参数
 */
export function export4gOrder(params) {
    return request.Get('/order/flowCard/list/export', {
        params: {
            ...params,
            refundEndTime: getEndTimeStamp(params.refundEndTime),
            paymentEndTime: getEndTimeStamp(params.paymentEndTime),
        },
        meta: {
            
            requestType: 'blob'
        },
    })
}
