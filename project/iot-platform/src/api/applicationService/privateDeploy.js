import { request } from "@/utils/request.js"

/** 获取我的私有部署记录 */
export function getMyDeployOrder() {
  return request.Get('/private-deploy/my')
}

/** 费用预览 */
export function previewDeployFee(data) {
  return request.Post('/private-deploy/preview-fee', data)
}

/** 发起/重提私有部署 */
export function submitDeployOrder(data) {
  return request.Post('/private-deploy/submit', data)
}

/** 获取月度费用明细 */
export function getMyMonthlyFees(params) {
  return request.Get('/private-deploy/monthly-fees', { params })
}

/** 导出月度费用明细 */
export function exportMyMonthlyFees(params) {
  return request.Get('/private-deploy/monthly-fees/export', {
    params,
    meta: { requestType: 'blob' },
  })
}

/** 获取服务区域列表 */
export function getServiceRegions(params) {
  return request.Get('/private-deploy/service-regions', { params })
}

/** 保存自定义域名 */
export function saveCustomDomain(data) {
  return request.Post('/private-deploy/custom-domain', data)
}
