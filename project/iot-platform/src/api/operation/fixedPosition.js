import { request } from '@/utils/request.js'

/**
 * 获取固定位策略列表
 * @param {string} slotCode - 推荐位编码
 * @returns {Promise}
 */
export function getFixedPositionStrategyList(slotCode) {
  return request.Get('/fixedPosition/strategy/list', {
    params: { slotCode },
    meta: {  },
  })
}

/**
 * 创建固定位策略
 * @param {Object} data - 策略数据
 * @returns {Promise}
 */
export function createFixedPositionStrategy(data) {
  return request.Post('/fixedPosition/strategy/create', data, {
    meta: {  },
  })
}

/**
 * 更新固定位策略
 * @param {Object} data - 策略数据
 * @returns {Promise}
 */
export function updateFixedPositionStrategy(data) {
  return request.Post('/fixedPosition/strategy/update', data, {
    meta: {  },
  })
}

/**
 * 删除固定位策略
 * @param {number} id - 策略ID
 * @returns {Promise}
 */
export function deleteFixedPositionStrategy(id) {
  return request.Delete('/fixedPosition/strategy/delete', {}, {
    params: { id },
    meta: {  },
  })
}
