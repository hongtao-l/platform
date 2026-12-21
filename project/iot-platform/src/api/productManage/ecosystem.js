import { request } from '@/utils/request.js'

/** 生态方案库列表 */
export function getEcosystemSolutionListAPI(data) {
  return request.Post('/ecosystem/solution/list', data, { meta: {} })
}

/** 方案详情 */
export function getEcosystemSolutionDetailAPI(solutionId) {
  return request.Get('/ecosystem/solution/detail', { params: { solutionId }, meta: {} })
}

/** 提交上架申请 */
export function submitEcosystemSolutionAPI(data) {
  return request.Post('/ecosystem/solution/submit', data, { meta: {} })
}

/** 选用方案（创建派生产品） */
export function adoptEcosystemSolutionAPI(data) {
  return request.Post('/ecosystem/solution/adopt', data, { meta: {} })
}

/** 我的方案列表 */
export function getMySolutionListAPI(data) {
  return request.Post('/ecosystem/solution/myList', data, { meta: {} })
}

/** 方案使用统计 */
export function getSolutionUsageStatsAPI(solutionId) {
  return request.Get('/ecosystem/solution/usageStats', { params: { solutionId }, meta: {} })
}

/** 下架方案 */
export function removeSolutionAPI(data) {
  return request.Post('/ecosystem/solution/remove', data, { meta: {} })
}

/** 编辑方案 */
export function updateSolutionAPI(data) {
  return request.Post('/ecosystem/solution/update', data, { meta: {} })
}

/** 重新提交上架 */
export function resubmitSolutionAPI(data) {
  return request.Post('/ecosystem/solution/resubmit', data, { meta: {} })
}

/** 生态方案审核列表 */
export function getEcosystemSolutionAuditListAPI(data) {
  return request.Post('/ecosystem/solution/audit/list', data, { meta: {} })
}
