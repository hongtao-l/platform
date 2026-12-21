import { request } from '@/utils/request.js'

/** 平台按企业统计分销记录数（module=my|proxy） */
export function getDistributionPlatformStats(params) {
  return request.Get('/distribution/platformCompanyStats', { params })
}

/** 平台按企业统计分润记录数（module=app|again|expend|income|businessRule|adConfig|adExpend|adIncome） */
export function getProfitSharePlatformStats(params) {
  return request.Get('/profitShare/platformCompanyStats', { params })
}
