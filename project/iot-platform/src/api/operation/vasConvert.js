import { request } from '@/utils/request.js'

/**
 * 获取增值转化运营策略列表
 * @param {Object} data - 查询参数
 */
export function listVasConvertStrategy(data) {
  return request.Post('/vasConvert/list', data, { meta: {} })
}

/**
 * 获取策略详情
 * @param {Object} params - { id }
 */
export function getVasConvertStrategyDetail(params) {
  return request.Get('/vasConvert/detail', { params, meta: {} })
}

/**
 * 创建策略
 * @param {Object} data
 */
export function createVasConvertStrategy(data) {
  return request.Post('/vasConvert/create', data, { meta: {} })
}

/**
 * 更新策略
 * @param {Object} data
 */
export function updateVasConvertStrategy(data) {
  return request.Post('/vasConvert/update', data, { meta: {} })
}

/**
 * 启用/禁用策略
 * @param {Object} data - { id, status }
 */
export function updateVasConvertStrategyStatus(data) {
  return request.Post('/vasConvert/status', data, { meta: {} })
}

/**
 * 删除策略
 * @param {Object} params - { id }
 */
export function deleteVasConvertStrategy(params) {
  return request.Delete('/vasConvert/delete', {}, { params, meta: {} })
}
