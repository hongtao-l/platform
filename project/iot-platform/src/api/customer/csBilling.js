import { request } from '@/utils/request.js'

// 企业端：Token 用量与账单
export function getCsTokenUsageSummary(data) {
  return request.Post('/cs/ent/token/usage/summary', data, { meta: {} })
}

export function listCsTokenBills(data) {
  return request.Post('/cs/ent/token/bill/list', data, { meta: {} })
}

export function getCsTokenBillDetail(data) {
  return request.Post('/cs/ent/token/bill/detail', data, { meta: {} })
}

// 企业端：坐席概览/购买/订单
export function getCsSeatOverview(data) {
  return request.Post('/cs/ent/seat/overview', data, { meta: {} })
}

export function purchaseCsSeat(data) {
  return request.Post('/cs/ent/seat/purchase', data, { meta: {} })
}

export function retryCsSeatOrder(data) {
  return request.Post('/cs/ent/seat/order/retry', data, { meta: {} })
}

export function listCsSeatOrders(data) {
  return request.Post('/cs/ent/seat/order/list', data, { meta: {} })
}

export function getCsSeatOrderDetail(data) {
  return request.Post('/cs/ent/seat/order/detail', data, { meta: {} })
}
