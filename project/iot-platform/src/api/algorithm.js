import { request } from '@/utils/request.js'

const BASE = '/iot'

// ==================== 算法管理 ====================

/** 分页查询算法列表 */
export function pageAlgorithm(params) {
  return request.Post(`${BASE}/algorithm/page`, params, { meta: {} })
}

/** 查询算法详情 */
export function getAlgorithmDetail(params) {
  return request.Get(`${BASE}/algorithm/detail`, { params, meta: {} })
}

/** 获取全量算法列表（下拉框/穿梭框用） */
export function listAllAlgorithm() {
  return request.Get(`${BASE}/algorithm/all`, { meta: {} })
}

/** 添加算法 */
export function addAlgorithm(data) {
  return request.Post(`${BASE}/algorithm/add`, data, { meta: {} })
}

/** 更新算法 */
export function updateAlgorithm(data) {
  return request.Post(`${BASE}/algorithm/update`, data, { meta: {} })
}

/** 删除算法 */
export function deleteAlgorithm(id) {
  return request.Delete(`${BASE}/algorithm/delete`, {}, { params: { id }, meta: {} })
}

// ==================== 事件管理 ====================

/** 分页查询事件列表 */
export function pageEvent(params) {
  return request.Post(`${BASE}/event/page`, params, { meta: {} })
}

/** 查询事件详情 */
export function getEventDetail(params) {
  return request.Get(`${BASE}/event/detail`, { params, meta: {} })
}

/** 获取全量事件列表（穿梭框用） */
export function listAllEvent() {
  return request.Get(`${BASE}/event/all`, { meta: {} })
}

/** 添加事件 */
export function addEvent(data) {
  return request.Post(`${BASE}/event/add`, data, { meta: {} })
}

/** 更新事件 */
export function updateEvent(data) {
  return request.Post(`${BASE}/event/update`, data, { meta: {} })
}

/** 删除事件 */
export function deleteEvent(id) {
  return request.Delete(`${BASE}/event/delete`, {}, { params: { id }, meta: {} })
}

// ==================== 算法能力关联 ====================

/** 分页获取算法已关联能力（按模块分组） */
export function getAlgorithmCapabilities(data) {
  return request.Get(`${BASE}/algorithm/capabilities`, { params: data, meta: {} })
}

/** 获取可选能力（穿梭框左侧，排除已关联） */
export function getAvailableCapabilities(params) {
  return request.Get(`${BASE}/algorithm/available-capabilities`, { params, meta: {} })
}

/** 批量导入能力到算法 */
export function importCapabilities(data) {
  return request.Post(`${BASE}/algorithm/capabilities/import`, data, { meta: {} })
}

/** 编辑算法下能力参数 */
export function updateAlgorithmCapability(data) {
  return request.Post(`${BASE}/algorithm/capabilities/update`, data, { meta: {} })
}

/** 移除算法能力关联 */
export function removeAlgorithmCapability(id) {
  return request.Delete(`${BASE}/algorithm/capabilities/delete`, {}, { params: { id }, meta: {} })
}

// ==================== 算法服务关联 ====================

/** 获取算法已绑定服务列表 */
export function getAlgorithmServices(params) {
  return request.Get(`${BASE}/algorithm/services`, { params, meta: {} })
}

/** 获取可绑定服务列表 */
export function getAvailableServices() {
  return request.Get(`${BASE}/algorithm/available-services`, { meta: {} })
}

/** 批量绑定服务 */
export function bindAlgorithmServices(data) {
  return request.Post(`${BASE}/algorithm/services/bind`, data, { meta: {} })
}

/** 解绑单个服务 */
export function unbindAlgorithmService(params) {
  return request.Delete(`${BASE}/algorithm/services/unbind`, {}, { params, meta: {} })
}

// ==================== 算法事件关联（物模型路由版用） ====================

/** 获取算法已关联事件列表 */
export function getAlgorithmEvents(params) {
  return request.Get(`${BASE}/algorithm/events`, { params, meta: {} })
}

/** 批量绑定事件 */
export function bindAlgorithmEvents(data) {
  return request.Post(`${BASE}/algorithm/events/bind`, data, { meta: {} })
}

/** 解绑单个事件 */
export function unbindAlgorithmEvent(params) {
  return request.Delete(`${BASE}/algorithm/events/unbind`, {}, { params, meta: {} })
}

// ==================== 服务类型只读反显 ====================

/** 查询服务类型已绑定物模型 */
export function getBoundAlgorithms(serviceId) {
  return request.Get(`${BASE}/algorithm/service-algorithms`, { params: { serviceID: serviceId } }, { meta: {} })
}
