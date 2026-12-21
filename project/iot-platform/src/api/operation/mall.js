import { request } from '@/utils/request.js'

/**
 * 获取商城位策略列表
 * @param {string} appId - 应用ID
 * @returns {Promise}
 */
export function getMallStrategyList(appId) {
  return request.Get('/mall/strategy/list', {
    params: { appId },
    meta: {  },
  })
}

/**
 * 创建商城位策略
 * @param {Object} data - 策略数据
 * @returns {Promise}
 */
export function createMallStrategy(data) {
  return request.Post('/mall/strategy', data, {
    meta: {  },
  })
}

/**
 * 更新商城位策略
 * @param {Object} data - 策略数据
 * @returns {Promise}
 */
export function updateMallStrategy(data) {
  return request.Put('/mall/strategy', data, {
    meta: {  },
  })
}

/**
 * 获取商城位策略详情
 * @param {number} id - 策略ID
 * @returns {Promise}
 */
export function getMallStrategyDetail(id) {
  return request.Get(`/mall/strategy/${id}`, {
    meta: {  },
  })
}

/**
 * 删除商城位策略
 * @param {number} id - 策略ID
 * @returns {Promise}
 */
export function deleteMallStrategy(id) {
  return request.Delete(`/mall/strategy/${id}`,{}, {
    meta: {  },
  })
}

/**
 * 获取策略分类列表
 * @param {number} strategyId - 策略ID
 * @returns {Promise}
 */
export function getStrategyCategoryList(strategyId) {
  return request.Get('/mall/strategy/category/list', {
    params: { strategyId },
    meta: {  },
  })
}

/**
 * 创建策略分类
 * @param {Object} data - 分类数据
 * @returns {Promise}
 */
export function createStrategyCategory(data) {
  return request.Post('/mall/strategy/category', data, {
    meta: {  },
  })
}

/**
 * 更新策略分类
 * @param {Object} data - 分类数据
 * @returns {Promise}
 */
export function updateStrategyCategory(data) {
  return request.Put('/mall/strategy/category', data, {
    meta: {  },
  })
}

/**
 * 删除策略分类
 * @param {number} id - 分类ID
 * @returns {Promise}
 */
export function deleteStrategyCategory(id) {
  return request.Delete(`/mall/strategy/category/${id}`,{}, {
    meta: {  },
  })
}

/**
 * 更新策略分类排序
 * @param {Object} data - 排序数据
 * @returns {Promise}
 */
export function updateCategorySort(data) {
  return request.Post('/mall/strategy/category/sort', data, {
    meta: {  },
  })
}

/**
 * 获取策略套餐配置列表
 * @param {number} strategyId - 策略ID
 * @returns {Promise}
 */
export function getStrategyPackageList(strategyId) {
  return request.Get('/mall/strategy/package/list', {
    params: { strategyId },
    meta: {  },
  })
}

/**
 * 添加策略套餐配置
 * @param {Object} data - 套餐配置数据
 * @returns {Promise}
 */
export function addStrategyPackage(data) {
  return request.Post('/mall/strategy/package', data, {
    meta: {  },
  })
}

/**
 * 移除策略套餐配置
 * @param {number} id - 配置ID
 * @returns {Promise}
 */
export function removeStrategyPackage(id) {
  return request.Delete(`/mall/strategy/package/${id}`,{}, {
    meta: {  },
  })
}

/**
 * 更新策略套餐上架状态
 * @param {Object} data - 状态数据
 * @returns {Promise}
 */
export function updatePackageStatus(data) {
  return request.Post('/mall/strategy/package/status', data, {
    meta: {  },
  })
}

/**
 * 更新策略套餐排序
 * @param {Object} data - 排序数据 { items: [{ id, sortOrder }] }
 * @returns {Promise}
 */
export function updatePackageSort(data) {
  return request.Post('/mall/strategy/package/sort', data, {
    meta: {  },
  })
}

/**
 * 获取套餐选择列表（用于推荐位漏斗等场景）
 * @param {Object} params - 筛选参数
 * @returns {Promise}
 */
/**
 * 获取策略投放APP列表
 * @returns {Promise}
 */
export function getReleaseAppList() {
  return request.Get('/mall/strategy/releaseapplist', {
    meta: {  },
  })
}

export function getPackageListForSelect(params = {}) {
  return request.Get('/mall/strategy/packagelistForSelect', {
    params,
    meta: {  },
  })
}
