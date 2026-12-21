import { request } from "@/utils/request.js"

/** 私有部署审核列表 */
export function listDeployOrders(data) {
  return request.Post('/private-deploy/list', data)
}

/** 审核通过/驳回 */
export function auditDeployOrder(data) {
  return request.Post('/private-deploy/audit', data)
}

/** 部署服务 */
export function deployService(data) {
  return request.Post('/private-deploy/deploy', data)
}

/** 重新部署 */
export function reDeployService(data) {
  return request.Post('/private-deploy/re-deploy', data)
}

/** 获取部署进度 */
export function getDeployProgress(params) {
  return request.Get('/private-deploy/deploy-progress', { params })
}

/** 查看月度账单 */
export function getBillDetail(params) {
  return request.Get('/private-deploy/bill-detail', { params })
}

/** 导出月度账单 */
export function exportBillDetail(params) {
  return request.Get('/private-deploy/bill-detail/export', {
    params,
    meta: { requestType: 'blob' },
  })
}

/** 发起升配 */
export function initiateUpgrade(data) {
  return request.Post('/private-deploy/upgrade', data)
}

/** 查看升配进度 */
export function getUpgradeProgress(params) {
  return request.Get('/private-deploy/upgrade-progress', { params })
}

/** 附加月费列表 */
export function listAdditionalFees(params) {
  return request.Get('/private-deploy/additional-fees', { params })
}

/** 导出弹性账单 */
export function exportAdditionalFees(params) {
  return request.Get('/private-deploy/additional-fees/export', {
    params,
    meta: { requestType: 'blob' },
  })
}
