import { request } from '@/utils/request.js'

const BASE = '/order/dashboard/vas'

/** ① 核心指标（全量累计，无时间参数） */
export function getOverview() {
  return request.Get(`${BASE}/overview`, { meta: { server: 'Go' } })
}

/** ② 订单量趋势 + ④ 营收趋势（共享时间范围） */
export function getTrend(params) {
  return request.Get(`${BASE}/trend`, { params, meta: { server: 'Go' } })
}

/** ③ 首复购 */
export function getFirstRepeat(params) {
  return request.Get(`${BASE}/firstRepeat`, { params, meta: { server: 'Go' } })
}

/** ⑤ 畅销套餐 Top5 */
export function getHotPackage(params) {
  return request.Get(`${BASE}/hotPackage`, { params, meta: { server: 'Go' } })
}

/** ⑥ 客户价值排名 */
export function getCustomerRank(params) {
  return request.Get(`${BASE}/customerRank`, { params, meta: { server: 'Go' } })
}

/** ⑦ 明星产品 */
export function getProductRank(params) {
  return request.Get(`${BASE}/productRank`, { params, meta: { server: 'Go' } })
}
