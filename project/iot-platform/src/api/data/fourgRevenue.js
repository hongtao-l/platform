import { request } from '@/utils/request'

/**
 * 4G流量收益看板（拆分为 7 个板块接口，按板块独立请求、按各自参数联动）
 * 趋势板块：rangeType(1-6)/startTime/endTime；口径板块：refundCaliber(1剔除/2包含)
 */

// ① 核心指标（全量，不随时间范围变化）
export function getFourGMetrics(params = {}) {
  return request.Get('/entdata/fourg/revenue/metrics', {
    params,
    meta: { server: 'Go' }
  })
}

// ② 订单量趋势（随 rangeType/startTime/endTime 变化）
export function getFourGOrderTrend(params = {}) {
  return request.Get('/entdata/fourg/revenue/orderTrend', {
    params,
    meta: { server: 'Go' }
  })
}

// ③ 营收趋势（随 rangeType/startTime/endTime 变化）
export function getFourGRevenueTrend(params = {}) {
  return request.Get('/entdata/fourg/revenue/revenueTrend', {
    params,
    meta: { server: 'Go' }
  })
}

// ④ 首充复充（全量，随 refundCaliber 变化）
export function getFourGFirstRecharge(params = {}) {
  return request.Get('/entdata/fourg/revenue/firstRecharge', {
    params,
    meta: { server: 'Go' }
  })
}

// ⑤ 套餐畅销（全量，随 refundCaliber 变化；返回全部套餐，分页由前端承担）
export function getFourGTopPackages(params = {}) {
  return request.Get('/entdata/fourg/revenue/topPackages', {
    params,
    meta: { server: 'Go' }
  })
}

// ⑥ 卡商排名（全量有效口径，默认按有效单量降序）
export function getFourGMerchantRank(params = {}) {
  return request.Get('/entdata/fourg/revenue/merchantRank', {
    params,
    meta: { server: 'Go' }
  })
}

// ⑦ 流量套餐排名（全量有效口径，默认按有效单量降序）
export function getFourGPackageRank(params = {}) {
  return request.Get('/entdata/fourg/revenue/packageRank', {
    params,
    meta: { server: 'Go' }
  })
}
