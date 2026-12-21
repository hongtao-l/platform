import { getEndTimeStamp } from '@/utils/index.js'
import { request } from '@/utils/request.js'

/** 获取生产授权采购订单列表 */
export function getProductionOrderList(params) {
  return request.Get('/order/producePurchaseOrder/list', {
    params: {
      ...params,
      endTime: getEndTimeStamp(params.endTime),
    },
    meta: {  },
  })
}
