import { request } from '@/utils/request.js'

// 平台端：客服商务配置
export function getCsBusinessConfig(data) {
  return request.Post('/cs/admin/business/config/get', data, { meta: {} })
}

export function saveCsBusinessConfig(data) {
  return request.Post('/cs/admin/business/config/save', data, { meta: {} })
}

// 平台端：Token 日账单
export function listCsAdminTokenBills(data) {
  return request.Post('/cs/admin/token/bill/list', data, { meta: {} })
}

export function rebillCsTokenBill(data) {
  return request.Post('/cs/admin/token/bill/rebill', data, { meta: {} })
}

// 平台端：模型价
export function listCsModelPrices(data) {
  return request.Post('/cs/admin/model/price/list', data, { meta: {} })
}

export function saveCsModelPrice(data) {
  return request.Post('/cs/admin/model/price/save', data, { meta: {} })
}

export function deleteCsModelPrice(data) {
  return request.Post('/cs/admin/model/price/delete', data, { meta: {} })
}

// 平台端：坐席订单
export function listCsAdminSeatOrders(data) {
  return request.Post('/cs/admin/seat/order/list', data, { meta: {} })
}

export function getCsAdminSeatOrderDetail(data) {
  return request.Post('/cs/admin/seat/order/detail', data, { meta: {} })
}

export function refundCsSeatOrder(data) {
  return request.Post('/cs/admin/seat/order/refund', data, { meta: {} })
}
