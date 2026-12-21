import { request } from "@/utils/request.js"

/** 授权SaaS列表(产品侧) */
export function getAuthorizedSaasList(params) {
  return request.Post('/authorized-saas/list', params)
}

/** 发起授权申请 */
export function applyAuthorization(data) {
  return request.Post('/authorized-saas/apply', data)
}

/** 撤销授权申请 */
export function revokeAuthorization(data) {
  return request.Post('/authorized-saas/revoke', data)
}
