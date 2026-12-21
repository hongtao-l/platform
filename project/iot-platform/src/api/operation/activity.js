import { request } from '@/utils/request.js'

// ==================== 活动策略 ====================

/** 获取活动策略列表 */
export function getActivityStrategyList(params) {
  return request.Get('/activity/strategy/list', { params, meta: {} })
}

/** 创建活动策略 */
export function createActivityStrategy(data) {
  return request.Post('/activity/strategy/create', data, { meta: {} })
}

/** 更新活动策略 */
export function updateActivityStrategy(data) {
  return request.Post('/activity/strategy/update', data, { meta: {} })
}

/** 获取活动策略详情 */
export function getActivityStrategyDetail(id) {
  return request.Get('/activity/strategy/detail', { params: { id }, meta: {} })
}

/** 删除活动策略（软删除） */
export function deleteActivityStrategy(id) {
  return request.Delete('/activity/strategy/delete', {}, { params: { id }, meta: {} })
}

// ==================== 状态流转 ====================

/** 发布活动 */
export function publishActivityStrategy(id) {
  return request.Post('/activity/strategy/publish', { id }, { meta: {} })
}

/** 暂停活动 */
export function pauseActivityStrategy(id) {
  return request.Post('/activity/strategy/pause', { id }, { meta: {} })
}

/** 恢复活动 */
export function resumeActivityStrategy(id) {
  return request.Post('/activity/strategy/resume', { id }, { meta: {} })
}

/** 结束活动 */
export function endActivityStrategy(id) {
  return request.Post('/activity/strategy/end', { id }, { meta: {} })
}

// ==================== 活动地址 ====================

/** 获取地址列表 */
export function getActivityAddressList(params) {
  return request.Get('/activity/address/list', { params, meta: {} })
}

/** 创建地址 */
export function createActivityAddress(data) {
  return request.Post('/activity/address/create', data, { meta: {} })
}

/** 更新地址 */
export function updateActivityAddress(data) {
  return request.Post('/activity/address/update', data, { meta: {} })
}

/** 删除地址 */
export function deleteActivityAddress(id) {
  return request.Delete('/activity/address/delete', {}, { params: { id }, meta: {} })
}

// ==================== 活动套餐配置 ====================

/** 获取策略已配置套餐列表 */
export function getStrategyPackageList(strategyId) {
  return request.Get('/activity/strategy/package/list', { params: { strategyId }, meta: {} })
}

/** 更新策略套餐列表（全量替换 package_ids，顺序即排序） */
export function updateStrategyPackages(data) {
  return request.Post('/activity/strategy/package/update', data, { meta: {} })
}

/** 获取可选套餐列表（排除已配置） */
export function getAvailablePackages(params) {
  return request.Get('/activity/strategy/package/available', { params, meta: {} })
}

// ==================== 辅助查询 ====================

/** 获取活动位可选APP列表 */
export function getActivityAppList() {
  return request.Get('/activity/app/list', { meta: {} })
}

/** 获取活动位用户分群列表 */
export function getActivitySegments() {
  return request.Get('/activity/segment/list', { meta: {} })
}

/** 活动套餐上下架 */
export function updatePackageStatus(strategyId, packageId, status) {
  return request.Post('/activity/strategy/package/status', { strategyId, packageId, status }, { meta: {} })
}

/** 移除活动套餐 */
export function removeActivityPackage(strategyId, packageId) {
  return request.Post('/activity/strategy/package/remove', { strategyId, packageId }, { meta: {} })
}
