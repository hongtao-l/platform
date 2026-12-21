import { request } from "@/utils/request.js"

// ===== SaaS 注册与信息 =====

/** 注册SaaS */
export function registerSaas(data) {
  return request.Post('/saas/register', data)
}

/** 获取SaaS详情 */
export function getSaasDetail() {
  return request.Get('/saas/detail')
}

/** 更新SaaS基本信息 */
export function updateSaasInfo(data) {
  return request.Post('/saas/update', data)
}

// ===== IP 白名单 =====

/** 保存IP白名单 */
export function saveIpWhitelist(data) {
  return request.Post('/saas/ip-whitelist/save', data)
}

/** 获取IP白名单 */
export function getIpWhitelist() {
  return request.Get('/saas/ip-whitelist/list')
}

// ===== SK 管理 =====

/** 查看SK（密码验证） */
export function viewSK(data) {
  return request.Post('/saas/view-sk', data)
}

/** 重置SK（密码验证） */
export function resetSK(data) {
  return request.Post('/saas/reset-sk', data)
}

/** 查询SK操作锁状态（不计次、不验证密码） */
export function getSKLockStatus() {
  return request.Get('/saas/sk-lock-status')
}

// ===== Topic =====

/** 获取Topic列表 */
export function getTopicList(notMessage = false) {
  return request.Get('/saas/topics', notMessage ? { meta: { notMessage: true } } : undefined)
}

/** 保存Topic订阅 */
export function saveTopicSubscription(data) {
  return request.Post('/saas/topics/save', data)
}

// ===== SaaS侧授权管理 =====

/** SaaS侧-授权申请列表 */
export function getSaasAuthList(params) {
  return request.Post('/saas/authorization/list', params)
}

/** 同意授权 */
export function approveAuthorization(data) {
  return request.Post('/saas/authorization/approve', data)
}

/** 拒绝授权 */
export function rejectAuthorization(data) {
  return request.Post('/saas/authorization/reject', data)
}

/** 取消授权 */
export function cancelAuthorization(data) {
  return request.Post('/saas/authorization/cancel', data)
}

/** 根据SaaSID查询基本信息（用于授权前校验） */
export function getSaasBrief(params) {
  return request.Get('/saas/query', { params })
}

/** 获取已发起授权的产品下拉列表 */
export function getAuthProducts(params) {
  return request.Get('/saas/authorization/products', { params })
}
