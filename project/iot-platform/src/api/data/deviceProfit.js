import { request } from '@/utils/request'

/**
 * 设备盈亏分析（数据 → 经营看板）
 * 后端只返回周期/数量/成本/双币种营收，盈亏由前端按日折算单价与汇率计算。
 */

// 核心指标 + 产品盈亏分析（累计口径）
export function getDeviceProfitOverview(params = {}) {
  return request.Get('/entdata/device/profit/overview', {
    params,
    meta: { server: 'Go' },
  })
}

// 设备状态趋势 + 设备营收趋势（共用时间范围）
export function getDeviceProfitTrend(params = {}) {
  return request.Get('/entdata/device/profit/trend', {
    params,
    meta: { server: 'Go' },
  })
}

// 指定产品的批次明细
export function getDeviceProfitBatches(params = {}) {
  return request.Get('/entdata/device/profit/batches', {
    params,
    meta: { server: 'Go' },
  })
}
